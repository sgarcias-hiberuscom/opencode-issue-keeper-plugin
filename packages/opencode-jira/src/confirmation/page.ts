import { micromark } from "micromark";
import { gfmTable, gfmTableHtml } from "micromark-extension-gfm-table";
import type { ChangeConfirmation } from "../core/confirmation.js";
import { renderComment } from "./comment.js";

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const style = `
:root{color-scheme:dark;--bg:#0a0a0a;--panel:#141414;--element:#1e1e1e;--border:#2a2a2a;--text:#eee;--muted:#aaa;--accent:#fab283;--info:#8ebeff;--ok:#7fd88f;--err:#e06c75;--warn:#f5a742;--code:#b9a2e8}
@media(prefers-color-scheme:light){:root{color-scheme:light;--bg:#fff;--panel:#fafafa;--element:#f0f0f0;--border:#ddd;--text:#1a1a1a;--muted:#555;--accent:#97440e;--info:#215fae;--ok:#267342;--err:#ad202d;--warn:#8b5510;--code:#633ba1}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:14px/1.6 ui-monospace,Menlo,Consolas,monospace}
.app{max-width:110ch;margin:auto;padding:1.5rem 2ch 0;min-height:100vh;display:flex;flex-direction:column}
header{display:flex;justify-content:space-between;gap:2ch;border-bottom:1px solid var(--border);padding-bottom:.5rem;margin-bottom:1.25rem}
.block{border-left:2px solid var(--border);background:var(--panel);padding:.75rem 2ch;margin:0 0 1rem;overflow-wrap:anywhere}
.ask{border-color:var(--warn)}.ok{border-color:var(--ok)}.err{border-color:var(--err)}.view{border-color:var(--accent)}
.title{font-weight:600}.icon{color:var(--warn);margin-right:1ch}.ok .icon{color:var(--ok)}.err .icon{color:var(--err)}
.muted,.end{color:var(--muted)}.kv{margin:.25rem 0 0}
.view h2{color:var(--accent);font-size:1.35em;border-bottom:1px solid var(--border);padding-bottom:.2rem;margin:0 0 .5rem}
.view p,.view ul{margin:.5rem 0}.view a{color:var(--info)}.view code{color:var(--code)}
.view pre{background:var(--element);padding:.75rem 2ch;white-space:pre-wrap;border-left:2px solid var(--code)}.view pre code{color:var(--text)}
.view table{border-collapse:collapse;margin:.75rem 0}.view th,.view td{border:1px solid var(--border);padding:.15rem 1.5ch;text-align:left}.view th{color:var(--accent);background:var(--element)}
.view > table{width:100%;table-layout:fixed}.view > table th{white-space:nowrap}.view > table:not(.field-changes) th:first-child{width:clamp(7rem,24%,14rem)}.view > table td{overflow-wrap:break-word;word-break:normal}
.field-changes col:nth-child(1){width:20%}.field-changes col:nth-child(2){width:45%}.field-changes col:nth-child(3){width:35%}
@media(max-width:480px){
  .view > table th,.view > table td{padding-inline:.4rem}
  .view > table:not(.field-changes) th:first-child{width:clamp(5.5rem,24%,7rem)}
  .app:has(.field-changes){padding-inline:1ch}
  .view:has(> .field-changes){padding-inline:.5ch}
  .view > .field-changes{font-size:13px}
  .view > .field-changes th,.view > .field-changes td{padding-inline:.15rem}
  .view > .field-changes td:first-child{font-size:12px;padding-inline:1px}
}
.comment-preview{padding:.75rem 2ch;border:1px solid var(--border);background:var(--bg);font:14px/1.6 system-ui,sans-serif;overflow-x:auto}
.comment-preview h2{color:var(--text);border:0}.comment-preview :first-child{margin-top:0}.comment-preview :last-child{margin-bottom:0}
.comment-preview th p,.comment-preview td p,.comment-preview li p{margin:0}.comment-preview blockquote{margin:.5rem 0;padding-left:1rem;border-left:2px solid var(--border)}
.comment-link{color:var(--info);text-decoration:underline}.comment-mention{color:var(--info);background:var(--element);padding:0 .25em;border-radius:.25em}
.end{text-align:center;margin:.5rem 0 1rem}
.actions{position:sticky;bottom:0;background:var(--bg);padding:.75rem 0 1.25rem;border-top:1px solid var(--border);margin-top:auto}
.actions form{display:flex;align-items:center;gap:1ch;flex-wrap:wrap}.actions span{margin-left:auto}
button{font:inherit;border:0;cursor:pointer;padding:.2rem 1.5ch;background:var(--element);color:var(--text)}
button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}button:hover{background:var(--accent);color:var(--bg)}
`;

function shell(title: string, status: string, body: string): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">` +
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'">` +
    `<title>${escape(title)}</title><style>${style}</style></head><body><main class="app">` +
    `<header><b>issuekeeper · jira</b><span class="muted">${status}</span></header>${body}</main></body></html>`;
}

export function confirmationPage({ proposalId, payloadHash, text, bytes, hasFieldTable, comment, expiresAt, csrf, tool, viewId = proposalId }:
  Omit<ChangeConfirmation, "resource"> & { expiresAt: string; csrf: string; tool: string; viewId?: string }): string {
  const render = (source: string) => micromark(source, { extensions: [gfmTable(), { disable: { null: ["labelStartImage"] } }], htmlExtensions: [gfmTableHtml()] });
  const intro = render(text.slice(0, comment?.offset));
  // The generated field table precedes comments and attachments.
  const details = hasFieldTable ? intro.replace("<table>", '<table class="field-changes"><colgroup><col><col><col></colgroup>') : intro;
  const html = comment ? `${details}<section class="comment-preview" aria-label="Vista previa del comentario">${renderComment(comment.document, escape)}</section>${render(text.slice(comment.offset))}` : details;
  return shell(`Confirmar ${proposalId}`, "pendiente", `<p class="muted">${escape(tool)} · esperando tu decisión</p>` +
    `<section class="block ask"><div class="title"><span class="icon">△</span>Confirmación requerida</div>` +
    `<p class="kv">Propuesta <code>${escape(proposalId)}</code></p>` +
    `<p class="kv">SHA-256 <code>${escape(payloadHash)}</code></p>` +
    `<p class="kv">Tamaño <code>${escape(String(bytes))} bytes</code> · Caduca <time>${escape(expiresAt)}</time></p></section>` +
    `<section class="block view">${html}</section><p class="end">── fin de la propuesta ──</p>` +
    `<footer class="actions"><form method="post" action="/view/${escape(encodeURIComponent(viewId))}/decision">` +
    `<input type="hidden" name="csrf" value="${escape(csrf)}"><input type="hidden" name="hash" value="${escape(payloadHash)}">` +
    `<button name="decision" value="once">Confirmar</button><button name="decision" value="reject">Rechazar</button>` +
    `<span class="muted">se aplica una sola vez · revisa la propuesta entera</span></form></footer>`);
}

const notices = {
  confirmed: ["Cambio confirmado", "✓", "ok", "confirmada"],
  rejected: ["Cambio rechazado", "✕", "err", "cerrada"],
  closed: ["Esta propuesta ya no se puede confirmar", "△", "ask", "cerrada"],
  invalid: ["Solicitud no válida", "△", "ask", "aviso"],
} as const;

export function confirmationNotice(kind: keyof typeof notices, detail: string): string {
  const [title, icon, variant, status] = notices[kind];
  return shell(title, status, `<section class="block ${variant}"><h1 class="title"><span class="icon">${icon}</span>${title}</h1>` +
    `<p class="muted">${escape(detail)}</p></section>`);
}
