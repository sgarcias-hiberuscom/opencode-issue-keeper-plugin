import { mkdtemp, rm } from "node:fs/promises";
import { expect, it } from "vitest";
import { changeConfirmation, maxConfirmationBytes } from "../../src/core/confirmation.js";
import { publication } from "../../src/core/comment.js";
import { ChangeApplication } from "../../src/state/application.js";
import { ChangeStore } from "../../src/state/store.js";
import { instant, planFixture } from "../state-fixtures.js";

const file = { stagedRef: "private-staging-reference", publishedName: "informe|final.txt", size: 12, sha256: "c".repeat(64) };
const withFile = { files: [file], steps: [{ id: "attach", kind: "mutation" as const, fileRefs: [file.stagedRef] }] };

it.each([
  ["fields/set", planFixture({ payload: { previousFields: { summary: "Anterior" }, expectedFields: { summary: "Nuevo" } } }), ["Edición de campos", "| Campo | Valor actual | Acción |", "| summary | Anterior | Nuevo |"]],
  ["fields/update", planFixture({ payload: { previousFields: { labels: ["vieja"] }, request: { update: { labels: [{ add: "nueva" }, { remove: "vieja" }] } } } }), ["Edición de campos", "| labels | ` [\"vieja\"] ` | añadir: nueva; quitar: vieja |"]],
  ["comment/plain", planFixture({ kind: "comment", audience: "ticket", commentFormat: "plain", commentText: "Ana", mentions: [{ start: 0, end: 3, accountId: "person:1", displayName: "Ana" }], payload: { publication: { readable: "@Ana [person:1]" } } }), ["Comentario", "Comentario del ticket", "texto plano", "Texto que se publicará", "@Ana [person:1]", "Menciones", "Ana (person:1)"]],
  ["comment/markdown", planFixture({ kind: "comment", audience: "internal", commentFormat: "markdown", commentText: "Ana, revisa **esto**", mentions: [{ start: 0, end: 3, accountId: "person:1", displayName: "Ana" }], payload: { publication: { readable: "@Ana [person:1], revisa esto" } } }), ["Comentario", "Nota interna (solo equipo)", "Markdown", "Texto que se publicará", "Menciones", "Ana (person:1)"]],
  ["transition/named", planFixture({ kind: "transition", payload: { transition: { id: "11", from: { id: "10", name: "En curso" }, name: "Cerrar", to: { id: "21", name: "Cerrado" } }, previousFields: { resolution: null }, expectedFields: { resolution: "Done" } } }), ["Cambio de estado", "**Transición:** En curso → Cerrar → Cerrado", "| Campo | Valor actual | Acción |", "| resolution | null | Done |"]],
  ["transition/with resolution labels", planFixture({ kind: "transition", payload: { transition: { id: "11", name: "Cerrar", to: { id: "21", name: "Cerrado" } }, previousFields: { resolution: { id: "10001" } }, expectedFields: { resolution: { id: "10000" } }, resolutionLabels: { before: "Anterior | QA", after: "Listo" } } }), ["Cambio de estado", '**Transición:** Cerrar → Cerrado', '| resolution | ` {"id":"10001","name":"Anterior \\| QA"} ` | ` {"id":"10000","name":"Listo"} ` |']],
  ["transition/without origin", planFixture({ kind: "transition", payload: { transition: { id: "11", name: "Cerrar", to: { id: "21", name: "Cerrado" } } } }), ["Cambio de estado", "**Transición:** Cerrar → Cerrado"]],
  ["transition/legacy", planFixture({ kind: "transition", payload: { request: { transitionId: "11" } } }), ["Cambio de estado", "**Transición:** 11"]],
  ["upload", planFixture({ ...withFile, kind: "upload", audience: "ticket" }), ["Adjuntar archivos", "Comentario del ticket", "| Archivo | Tamaño | SHA-256 |", `| informe\\|final.txt | 12 bytes | ${file.sha256} |`]],
  ["comment-with-attachments", planFixture({ ...withFile, kind: "comment-with-attachments", audience: "public", commentText: "Adjunto", commentFormat: "plain" }), ["Adjuntar archivos con comentario", "Respuesta pública (cliente y participantes)", "texto plano", "Adjunto", "Menciones", "| Archivo | Tamaño | SHA-256 |"]],
] as const)("[7.3] describes %s in display order", (_kind, plan, details) => {
  const view = changeConfirmation(plan);
  let offset = 0;
  for (const part of ["## Confirmar cambio en Jira", "**Cuenta:**", "**Sitio:**", "**Ticket:**", "**Proyecto:**", "**Cambio:**", ...details, "**Fecha del ticket usada:**", "**Caduca:**", `Huella del cambio: ${view.payloadHash}`]) {
    const index = view.text.indexOf(part, offset);
    expect(index, part).toBeGreaterThanOrEqual(offset);
    offset = index + part.length;
  }
  expect(view.resource).toBe(`${plan.account}/issue/${plan.issueKey}/change/${plan.kind}/${plan.audience ?? "ticket"}/${view.payloadHash}`);
  expect(view.bytes).toBe(Buffer.byteLength(view.text) + (view.comment ? Buffer.byteLength(plan.commentText!) : 0));
});

it("[7.3] fences literal publication text and escapes field text", () => {
  const source = "<script>\n**negrita** |\n```";
  const comment = planFixture({ kind: "comment", audience: "ticket", commentFormat: "plain", commentText: source });
  expect(changeConfirmation(comment).text).toContain(`\n\`\`\`\`text\n${source}\n\`\`\`\`\n`);
  const fields = planFixture({ payload: { previousFields: { summary: "[x](javascript:alert(1))\n|otra" }, expectedFields: { summary: "Seguro" } } });
  expect(changeConfirmation(fields).text).toContain("| summary | \\[x\\](javascript:alert(1)) \\|otra | Seguro |");
});

it("[7.3] sorts fields and nested values without depending on key insertion order", () => {
  const plan = planFixture({ payload: { expectedFields: { z: { a: 1, b: 2 }, a: true }, warnings: ["Revisar | valor"] } });
  const reordered = { ...structuredClone(plan), payload: { warnings: ["Revisar | valor"], expectedFields: { a: true, z: { b: 2, a: 1 } } } };
  const view = changeConfirmation(plan);
  expect(changeConfirmation(reordered)).toEqual(view);
  expect(view.text).toContain('| a | — | true |\n| z | — | ` {"a":1,"b":2} ` |');
  expect(view.text).toContain("**Advertencias:**\n\n- Revisar \\| valor\n\nHuella del cambio:");
});

it("[7.3] does not expose private plan context, request internals or staging references", () => {
  const sentinel = "ik-sentinel-private";
  const plan = planFixture({ ...withFile, kind: "upload", audience: "ticket", payload: { upload: { stagingPath: "/tmp/private", token: sentinel } } });
  const { text } = changeConfirmation(plan);
  for (const value of ["credentialIdentity", "locationID", "policyFingerprint", "sessionID", plan.credentialIdentity, plan.locationID, plan.policyFingerprint, plan.sessionID, file.stagedRef, "/tmp/private", sentinel]) expect(text).not.toContain(value);
});

it.each(["vista de confirmación", "plan"] as const)("[7.3] rejects an oversized UTF-8 %s before persisting or requesting authorization", async (limit) => {
  const data = await mkdtemp("/tmp/opencode/jira-confirmation-");
  const commentText = limit === "plan" ? "界".repeat(99_000) : "é".repeat(maxConfirmationBytes / 2);
  const converted = limit === "plan" ? publication(commentText, "plain", [], "jsm") : undefined;
  const plan = planFixture({
    kind: "comment", audience: "internal", commentFormat: "plain", commentText,
    ...(converted ? { payload: { request: { kind: "jsm-comment", issueKey: "SYN-1", body: converted.wiki, public: false }, publication: { ...converted } } } : {}),
  });
  const resolve = async () => ({ sessionID: plan.sessionID, locationID: plan.locationID });
  const unexpected = () => { throw new Error("Unexpected write operation"); };
  const app = new ChangeApplication({ validate: async () => ({ ...plan, updated: plan.expectedUpdated, binding: undefined }), confirm: unexpected, send: unexpected, verify: unexpected }, { data, now: () => new Date(instant) });
  try {
    if (limit === "vista de confirmación") expect(() => changeConfirmation(plan)).toThrow(expect.objectContaining({ code: "RESPONSE_TOO_LARGE" }));
    await expect(app.prepareGenerated(async () => plan, { sessionID: plan.sessionID, signal: new AbortController().signal, resolve })).rejects.toMatchObject({ code: "RESPONSE_TOO_LARGE", message: expect.stringContaining(limit) });
    const store = new ChangeStore(data);
    try { expect(Object.values(store.countByState()).reduce((total, count) => total + count, 0)).toBe(0); } finally { store.close(); }
  } finally { await rm(data, { force: true, recursive: true }); }
});
