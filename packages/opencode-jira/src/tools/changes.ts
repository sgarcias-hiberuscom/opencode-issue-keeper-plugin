import { relative } from "node:path";
import type { Service } from "../core/service.js";
import { resolveChangeScope } from "../core/scope.js";
import { operations } from "../core/operation.js";
import type { HttpClient } from "../http.js";
import { confirmationScope, type ChangeContext } from "../state/application.js";
import type { ChangeRuntime } from "../state/runtime.js";
import { operatorSummary } from "../state/operator.js";
import { JiraChangeAdapter } from "../jira/changes.js";
import { JiraPreparation } from "../jira/preparation.js";
import { confirmChange } from "./change-permissions.js";
import type { ConfirmationServer } from "../confirmation/server.js";
import type { ChangeConfirmation } from "../core/confirmation.js";
import { cancellation, IssueKeeperError } from "../errors.js";
import { nativePermit, toolRegistrar, type Context, type Execution } from "./shared.js";
import * as schemas from "./change-schemas.js";

export async function registerChanges(ctx: Context, service: Service, http: HttpClient, runtime: ChangeRuntime, options: { data?: string; confirmation: ConfirmationServer }): Promise<void> {
  const { confirmation } = options;
  function dependencies(execution: Execution, tool: string, account?: string) {
    const context: ChangeContext = { sessionID: execution.sessionID, signal: execution.signal, resolve: async () => resolveChangeScope(execution.sessionID, () => ctx.session.get({ sessionID: execution.sessionID }), service.location), onAccount: (account) => { const operation = operations.getStore(); if (operation) operation.account = account; } };
    const read = async (issueKey: string) => { if (account) await nativePermit(ctx, execution, "jira.read", [`${account}/issue/${issueKey}`]); };
    const preparation = new JiraPreparation(service.config, http, service.location, read);
    const adapter = new JiraChangeAdapter(() => service.config, http, async (issueKey) => {
      // Apply resolves its alias only from the persisted, context-checked plan.
      if (account) await read(issueKey);
    }, { ...options, authorizeDownload: async (plan, id) => nativePermit(ctx, execution, "jira.download", [`${plan.account}/issue/${plan.issueKey}/attachment/${id}/verify`], { purpose: "SHA-256 del archivo publicado, sin abrir ni guardar contenido" }) });
    const ports = { validate: async (...args: Parameters<typeof adapter.validate>) => {
      const [plan] = args;
      if (!account) await nativePermit(ctx, execution, "jira.read", [`${plan.account}/issue/${plan.issueKey}`]);
      return adapter.validate(...args);
    }, send: adapter.send.bind(adapter), verify: adapter.verify.bind(adapter),
      confirm: (view: ChangeConfirmation, context: ChangeContext, expiresAt: string, validate: () => Promise<void>, scope: string) => confirmChange(ctx, execution, confirmation, view, context, expiresAt, tool, validate, scope),
    };
    return { context, preparation, ports };
  }
  await ctx.tool.transform((editor) => {
    const add = toolRegistrar(editor, ctx, service, true);
    add("issue_edit_metadata", "Consultar campos y operaciones editables del ticket, excluyendo restricciones locales. No autoriza escribir.", schemas.EditMetadataInput, async (input, execution) => { const d = dependencies(execution, "jira_issue_edit_metadata", input.account); return { data: await d.preparation.metadata(input, d.context) }; });
    add("transitions_list", "Consultar transiciones reales y requisitos del workflow. No escribir status como campo ni inventar IDs.", schemas.TransitionsInput, async (input, execution) => { const d = dependencies(execution, "jira_transitions_list", input.account); return { data: await d.preparation.metadata(input, d.context, true) }; });
    function prepare(kind: "fields" | "comment" | "transition" | "upload", input: Parameters<JiraPreparation["prepare"]>[1], execution: Execution) {
      const tool = { fields: "jira_issue_update_prepare", comment: "jira_comment_prepare", transition: "jira_transition_prepare", upload: "jira_attachment_upload_prepare" }[kind];
      const d = dependencies(execution, tool, input.account);
      return runtime.prepareAndApply((store, context) => d.preparation.prepare(kind, input, store, context, async (path) => {
        await nativePermit(ctx, execution, "read", [relative(service.location, path)], { purpose: "Copia privada de carga Jira; no abrir contenido al modelo" });
      }), d.context, d.ports).then((saved) => ({ account: saved.plan.account, data: { ...operatorSummary(saved), expiresAt: saved.plan.expiresAt, files: saved.plan.files.map(({ stagedRef: _, ...file }) => file), notificationDelivery: "unknown" } }));
    }
    const browser = " Avisa en el chat de la revisión pendiente, abre en el navegador la página de confirmación generada por el servidor y espera la decisión; si el usuario confirma, envía y verifica en esta misma llamada. No pidas que diga ‘aplica’ ni presentes tu resumen como la vista. Tras rechazo, caducidad o denegación, no reintentes; prepara de nuevo sólo si el usuario lo pide. Con CONFIRMATION_UNAVAILABLE explica que hace falta un escritorio con navegador.";
    add("issue_update_prepare", "Preparar atributos con fecha real y metadata. fields reemplaza; update admite operaciones validadas. No embeber comentarios, status ni adjuntos." + browser, schemas.UpdatePrepareInput, (input, execution) => prepare("fields", input, execution));
    add("comment_prepare", "Preparar comentario con audience obligatoria, plain por defecto o Markdown soportado; mentions son IDs validados y rangos UTF-16 de texto visible. No degrada formato. visibility sólo Platform. Valida audiencia y acceso de cada mención y devuelve MENTION_NOT_ALLOWED cuando corresponda; usa la persona elegida por el usuario aunque los candidatos figuren como unverified." + browser, schemas.CommentPrepareInput, (input, execution) => prepare("comment", input, execution));
    add("transition_prepare", "Preparar una transición obtenida de transitions_list, con fecha real y campos requeridos." + browser, schemas.TransitionPrepareInput, (input, execution) => prepare("transition", input, execution));
    add("attachment_upload_prepare", "Preparar copias privadas autorizadas, fijadas por hash, desde uploadRoots. No transmite temporales antes de la confirmación. audience explícita. Comentario opcional sólo JSM, publicado una sola vez con adjuntos; no repetir con comment_prepare." + browser, schemas.UploadPrepareInput, (input, execution) => prepare("upload", input, execution));
    add("change_apply", "Continuar sólo un proposalId de esta sesión y ubicación en estado prepared o con remanente pendiente acreditado. Abre de nuevo la página de confirmación con la misma vista. Otra sesión o ubicación devuelve PROPOSAL_INVALID. No reintenta mutaciones. Parcial/desconocido: consultar status/verify; no preparar duplicados ni cambiar de cuenta.", schemas.ApplyInput, async (input, execution) => {
      const d = dependencies(execution, "jira_change_apply");
      const reopening = await confirmation.reopen(input.proposalId, async () => {
        const scope = await d.context.resolve();
        cancellation(d.context.signal);
        return confirmationScope(scope);
      });
      if (reopening === "wrong-scope") throw new IssueKeeperError("PROPOSAL_INVALID", "La propuesta pertenece a otra sesión o ubicación.");
      const saved = await runtime.apply(input.proposalId, d.context, d.ports);
      return { account: saved.plan.account, data: { ...operatorSummary(saved), notificationDelivery: "unknown" } };
    });
  });
}
