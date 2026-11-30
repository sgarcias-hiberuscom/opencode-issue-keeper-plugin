import type { Plugin } from "@opencode/plugin";
import { permissionWait, type ChangeContext } from "../state/application.js";
import { cancellation, IssueKeeperError } from "../errors.js";
import type { ChangeConfirmation } from "../core/confirmation.js";
import type { ConfirmationServer } from "../confirmation/server.js";

type Context = Parameters<Plugin.Plugin["setup"]>[0];
type Editor = Parameters<Parameters<Context["tool"]["transform"]>[0]>[0];
type Execution = Parameters<Parameters<Editor["add"]>[0]["execute"]>[1];

const reviewPending = "Cambio pendiente de revisión en el navegador.";

export async function confirmChange(ctx: Context, execution: Execution, server: ConfirmationServer, confirmation: ChangeConfirmation, context: ChangeContext, expiresAt: string, tool: string, validate: () => Promise<void>, scope: string): Promise<void> {
  const { signal, sessionID } = context;
  cancellation(signal);
  const { resource, proposalId, payloadHash } = confirmation;
  let nativeFailure: { error: unknown } | undefined;
  const permission = ctx.permission.assert({ sessionID, agent: execution.agent,
    source: { type: "tool", messageID: execution.messageID, id: execution.id },
    action: "jira.write", resources: [resource], save: [resource], metadata: { proposalId, payloadHash },
  }).catch((error: unknown) => { nativeFailure = { error }; });
  try {
    await permissionWait(permission, signal, validate);
  } catch (error) {
    try {
      const requests = await ctx.permission.list({ sessionID });
      await Promise.allSettled(requests.filter((request) => request.action === "jira.write" && request.resources.length === 1 && request.resources[0] === resource)
        .map(({ id: requestID }) => ctx.permission.reply({ sessionID, requestID, decision: "reject", message: "La confirmación ya no está pendiente." })));
    } catch { /* The session may have already closed. */ }
    throw error;
  }
  if (nativeFailure) throw nativeFailure.error;
  cancellation(signal);
  await validate();
  cancellation(signal);
  try {
    await ctx.session.synthetic({
      sessionID, description: reviewPending,
      text: `${reviewPending} No hace falta responder en el chat; este aviso no aplica el cambio.`,
      resume: false,
    }, { signal });
  } catch {
    cancellation(signal);
    await execution.progress({ status: reviewPending, title: reviewPending }).catch(() => {});
  }
  cancellation(signal);
  const decision = await server.request({ confirmation, expiresAt, signal, tool, validate, scope });
  switch (decision) {
    case "once": return;
    case "aborted": cancellation(signal); throw new IssueKeeperError("CONFIRMATION_UNAVAILABLE", "La confirmación ya no está disponible.");
    case "expired": throw new IssueKeeperError("PROPOSAL_EXPIRED", "La propuesta ha caducado.");
    case "reject": throw new IssueKeeperError("CONFIRMATION_REJECTED", "Se rechazó el cambio en el navegador.");
    case "unavailable": throw new IssueKeeperError("CONFIRMATION_UNAVAILABLE", "No se pudo abrir el navegador para confirmar; use OpenCode en un escritorio con navegador.");
  }
}
