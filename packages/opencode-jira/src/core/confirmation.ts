import { canonicalJSON, planHash, validatePlan, type ChangePlan, type JsonValue } from "./proposals.js";
import { IssueKeeperError } from "../errors.js";

export interface ChangeConfirmation { proposalId: string; payloadHash: string; resource: string; text: string; bytes: number }
export const maxConfirmationBytes = 256 * 1024;

const kinds = { fields: "Edición de campos", comment: "Comentario", transition: "Cambio de estado", upload: "Adjuntar archivos", "comment-with-attachments": "Adjuntar archivos con comentario" };
const audiences = { ticket: "Comentario del ticket", internal: "Nota interna (solo equipo)", public: "Respuesta pública (cliente y participantes)" };
const record = (value: JsonValue | undefined): Record<string, JsonValue> =>
  value && typeof value === "object" && !Array.isArray(value) ? Object.assign(Object.create(null), value) : Object.create(null);
const escape = (text: string) => text.replace(/\r\n|[\r\n\t]/g, " ").replace(/[\\`*_\[\]<>|#!&+~-]/g, "\\$&");
function fence(text: string, length: number): string {
  for (const [run] of text.matchAll(/`+/g)) length = Math.max(length, run.length + 1);
  return "`".repeat(length);
}

function cell(value: JsonValue | undefined): string {
  if (value === undefined) return "—";
  if (value === "") return '`""`';
  if (typeof value !== "object" || value === null) return escape(String(value));
  const json = canonicalJSON(value).replaceAll("|", "\\|");
  const ticks = fence(json, 1);
  return `${ticks} ${json} ${ticks}`;
}

export function changeConfirmation(input: ChangePlan): ChangeConfirmation {
  const plan = validatePlan(input);
  const payloadHash = planHash(plan);
  const payload = record(plan.payload);
  const request = record(payload.request);
  const rows = ["## Confirmar cambio en Jira", "",
    `**Cuenta:** ${escape(plan.account)} · **Sitio:** ${escape(plan.site)}  `,
    `**Ticket:** [${escape(plan.issueKey)}](<${plan.site}/browse/${plan.issueKey}>) · **Proyecto:** ${escape(plan.projectKey)}  `,
    `**Cambio:** ${kinds[plan.kind]}`];
  if (plan.audience) rows.push("", `**Audiencia:** ${audiences[plan.audience]}`);
  const visibility = record(request.visibility);
  if ((visibility.type === "role" || visibility.type === "group") && typeof visibility.value === "string") {
    const type = visibility.type === "role" ? "Rol" : "Grupo";
    const id = typeof visibility.identifier === "string" && visibility.identifier !== visibility.value ? ` (${escape(visibility.identifier)})` : "";
    rows.push("", `**Visibilidad restringida:** ${type}: ${escape(visibility.value)}${id}`);
  }

  if (plan.kind === "transition") {
    const transition = record(payload.transition);
    const to = record(transition.to);
    const label = typeof transition.name === "string" && typeof to.name === "string"
      ? `${escape(transition.name)} → ${escape(to.name)}` : cell(transition.id ?? request.transitionId);
    rows.push("", `**Transición:** ${label}`);
  }
  if (plan.kind === "fields" || plan.kind === "transition") {
    const before = record(payload.previousFields);
    const after = record(payload.expectedFields);
    const updates = record(request.update);
    const fields = [...new Set([...Object.keys(before), ...Object.keys(after), ...Object.keys(updates)])].sort();
    if (fields.length) rows.push("", "| Campo | Antes | Después |", "| --- | --- | --- |", ...fields.map((field) => {
      const operations = updates[field];
      const final = Array.isArray(operations) ? operations.flatMap((operation) => {
        const { add, remove, set } = record(operation);
        return add !== undefined ? [`añadir: ${cell(add)}`] : remove !== undefined ? [`quitar: ${cell(remove)}`] : set !== undefined ? [cell(set)] : [];
      }).join("; ") : cell(after[field]);
      return `| ${escape(field)} | ${cell(before[field])} | ${final} |`;
    }));
  }
  if (plan.commentText !== undefined) {
    const { readable } = record(payload.publication);
    const comment = typeof readable === "string" ? readable : plan.commentText;
    const ticks = fence(comment, 3);
    rows.push("", `**Formato:** ${plan.commentFormat === "markdown" ? "Markdown" : "texto plano"}  `,
      "**Texto que se publicará:**", "", `${ticks}text`, comment, ticks, "", plan.mentions?.length ? "**Menciones:**" : "**Menciones:** ninguna");
    if (plan.mentions?.length) rows.push("", ...plan.mentions.map(({ displayName, accountId }) => `- ${escape(displayName)} (${escape(accountId)})`));
  }
  if (plan.files.length) rows.push("", "| Archivo | Tamaño | SHA-256 |", "| --- | --- | --- |",
    ...plan.files.map(({ publishedName, size, sha256 }) => `| ${escape(publishedName)} | ${size} bytes | ${sha256} |`));
  rows.push("", `**Fecha del ticket usada:** ${plan.expectedUpdated} · **Caduca:** ${plan.expiresAt}`);
  const warnings = Array.isArray(payload.warnings) ? payload.warnings.filter((value): value is string => typeof value === "string") : [];
  if (warnings.length) rows.push("", "**Advertencias:**", "", ...warnings.map((warning) => `- ${escape(warning)}`));
  rows.push("", `Huella del cambio: ${payloadHash}`);
  const text = rows.join("\n") + "\n";
  const bytes = Buffer.byteLength(text);
  if (bytes > maxConfirmationBytes) throw new IssueKeeperError("RESPONSE_TOO_LARGE", "El cambio no cabe en la vista de confirmación; divídalo en cambios más pequeños.");
  return Object.freeze({ proposalId: plan.id, payloadHash, resource: `${plan.account}/issue/${plan.issueKey}/change/${plan.kind}/${plan.audience ?? "ticket"}/${payloadHash}`, text, bytes });
}
