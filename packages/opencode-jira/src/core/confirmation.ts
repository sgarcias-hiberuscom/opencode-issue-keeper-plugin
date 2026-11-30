import { canonicalJSON, planHash, validatePlan, type ChangePlan, type JsonValue } from "./proposals.js";
import { IssueKeeperError } from "../errors.js";
import { publication } from "./comment.js";

export interface ChangeConfirmation {
  proposalId: string; payloadHash: string; resource: string; text: string; bytes: number;
  hasFieldTable?: true;
  comment?: { offset: number; document: JsonValue };
}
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

function cell(value: JsonValue | undefined, label?: JsonValue): string {
  if (value === undefined) return "—";
  if (value === "") return '`""`';
  if (typeof value !== "object" || value === null) return escape(String(value));
  const id = record(value).id;
  const display = typeof label === "string" && typeof id === "string" ? { id, name: label } : value;
  const json = canonicalJSON(display).replaceAll("|", "\\|");
  const ticks = fence(json, 1);
  return `${ticks} ${json} ${ticks}`;
}

export function changeConfirmation(input: ChangePlan): ChangeConfirmation {
  const plan = validatePlan(input);
  const payloadHash = planHash(plan);
  const payload = record(plan.payload);
  const request = record(payload.request);
  let comment: ChangeConfirmation["comment"];
  let commentBytes = 0;
  let hasFieldTable: true | undefined;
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
    const from = record(transition.from);
    const to = record(transition.to);
    const path = typeof transition.name === "string" && typeof to.name === "string"
      ? `${escape(transition.name)} → ${escape(to.name)}` : cell(transition.id ?? request.transitionId);
    const origin = typeof from.name === "string" ? escape(from.name) : typeof from.id === "string" ? `Estado ${escape(from.id)}` : undefined;
    rows.push("", `**Transición:** ${origin ? `${origin} → ` : ""}${path}`);
  }
  if (plan.kind === "fields" || plan.kind === "transition") {
    const before = record(payload.previousFields);
    const after = record(payload.expectedFields);
    const updates = record(request.update);
    const resolution = record(payload.resolutionLabels);
    const fields = [...new Set([...Object.keys(before), ...Object.keys(after), ...Object.keys(updates)])].sort();
    if (fields.length) hasFieldTable = true;
    if (hasFieldTable) rows.push("", "| Campo | Valor actual | Acción |", "| --- | --- | --- |", ...fields.map((field) => {
      const operations = updates[field];
      const final = Array.isArray(operations) ? operations.flatMap((operation) => {
        const { add, remove, set } = record(operation);
        return add !== undefined ? [`añadir: ${cell(add)}`] : remove !== undefined ? [`quitar: ${cell(remove)}`] : set !== undefined ? [cell(set)] : [];
      }).join("; ") : cell(after[field], field === "resolution" ? resolution.after : undefined);
      return `| ${escape(field)} | ${cell(before[field], field === "resolution" ? resolution.before : undefined)} | ${final} |`;
    }));
  }
  if (plan.commentText !== undefined) {
    const prepared = record(payload.publication);
    const markdown = plan.commentFormat === "markdown";
    rows.push("", `**Formato:** ${markdown ? "Markdown" : "texto plano"}  `,
      "**Texto que se publicará:**", "");
    if (markdown) {
      const document = prepared.adf ?? publication(plan.commentText, "markdown", plan.mentions, plan.audience === "ticket" ? "platform" : "jsm").adf;
      comment = { offset: rows.join("\n").length, document };
      commentBytes = Buffer.byteLength(plan.commentText);
    } else {
      const literal = typeof prepared.readable === "string" ? prepared.readable : plan.commentText;
      const ticks = fence(literal, 3);
      rows.push(`${ticks}text`, literal, ticks);
    }
    rows.push("", plan.mentions?.length ? "**Menciones:**" : "**Menciones:** ninguna");
    if (plan.mentions?.length) rows.push("", ...plan.mentions.map(({ displayName, accountId }) => `- ${escape(displayName)} (${escape(accountId)})`));
  }
  if (plan.files.length) rows.push("", "| Archivo | Tamaño | SHA-256 |", "| --- | --- | --- |",
    ...plan.files.map(({ publishedName, size, sha256 }) => `| ${escape(publishedName)} | ${size} bytes | ${sha256} |`));
  if (record(payload.upload).jsmFilenameSuffix === true) rows.push("", "Jira Service Management puede añadir al nombre el identificador UUID de la carga temporal. Se verifican el nombre resultante y el SHA-256 del archivo.");
  rows.push("", `**Fecha del ticket usada:** ${plan.expectedUpdated} · **Caduca:** ${plan.expiresAt}`);
  const warnings = Array.isArray(payload.warnings) ? payload.warnings.filter((value): value is string => typeof value === "string") : [];
  if (warnings.length) rows.push("", "**Advertencias:**", "", ...warnings.map((warning) => `- ${escape(warning)}`));
  rows.push("", `Huella del cambio: ${payloadHash}`);
  const text = rows.join("\n") + "\n";
  const bytes = Buffer.byteLength(text) + commentBytes;
  if (bytes > maxConfirmationBytes) throw new IssueKeeperError("RESPONSE_TOO_LARGE", "El cambio no cabe en la vista de confirmación; divídalo en cambios más pequeños.");
  return Object.freeze({ proposalId: plan.id, payloadHash, resource: `${plan.account}/issue/${plan.issueKey}/change/${plan.kind}/${plan.audience ?? "ticket"}/${payloadHash}`, text, bytes, ...(hasFieldTable ? { hasFieldTable } : {}), ...(comment ? { comment } : {}) });
}
