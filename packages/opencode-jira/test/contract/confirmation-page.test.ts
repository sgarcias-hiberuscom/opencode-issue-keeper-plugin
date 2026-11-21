import { expect, it } from "vitest";
import { confirmationNotice, confirmationPage } from "../../src/confirmation/page.js";
import { changeConfirmation } from "../../src/core/confirmation.js";
import { publication } from "../../src/core/comment.js";
import { planFixture } from "../state-fixtures.js";

it("[7.3] renders inert Markdown and one explicit decision form", () => {
  const plan = planFixture({ payload: { expectedFields: { summary: { value: "x|y" } } } });
  const view = changeConfirmation(plan);
  const input = { ...view, text: `${view.text}\n<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n![image](https://external.invalid/image.png)\n\n<img src=x>`, expiresAt: plan.expiresAt, csrf: 'secret"<', tool: "jira_update_prepare" };
  const html = confirmationPage(input);
  expect(html).toBe(confirmationPage({ ...input }));
  expect(html).toContain("<h2>Confirmar cambio en Jira</h2>");
  expect(html).toContain('<table class="field-changes"><colgroup><col><col><col></colgroup>');
  expect(html).toContain("<th>Campo</th>\n<th>Valor actual</th>\n<th>Acción</th>");
  expect(html).toContain('<code>{&quot;value&quot;:&quot;x|y&quot;}</code>');
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toMatch(/<script|href="javascript:|<link|<img|@import|autofocus|## Confirmar/i);
  expect(html).toContain('<form method="post" action="/view/proposal-1/decision">');
  expect(html).toContain('name="decision" value="once">Confirmar');
  expect(html).toContain('name="decision" value="reject">Rechazar');
  expect(html).toContain('name="csrf" value="secret&quot;&lt;"');
  expect(html).toContain(`name="hash" value="${view.payloadHash}"`);
});

it("[7.3] leaves attachment tables outside the field layout", () => {
  const file = { stagedRef: "staged", publishedName: "informe.txt", size: 12, sha256: "c".repeat(64) };
  const plan = planFixture({ kind: "upload", audience: "ticket", files: [file], steps: [{ id: "attach", kind: "mutation", fileRefs: [file.stagedRef] }] });
  const html = confirmationPage({ ...changeConfirmation(plan), expiresAt: plan.expiresAt, csrf: "fixture", tool: "jira_attachment_upload_prepare" });
  expect(html).toContain("<table>\n<thead>\n<tr>\n<th>Archivo</th>");
  expect(html).not.toContain('<table class="field-changes">');
});

it("[7.3] renders the prepared comment structure rather than source Markdown or flattened text", () => {
  const markdown = ["### Informe", "", "| Caso | Resultado |", "| --- | --- |", "| Formato | **Correcto** |", "", "- Revisar la tabla.", "- Revisar el código.", "", "```text", "a < b && b > c", "```"].join("\n");
  const prepared = publication(markdown, "markdown", [], "jsm");
  const plan = planFixture({
    kind: "comment", audience: "internal", commentFormat: "markdown", commentText: markdown,
    payload: { publication: { ...prepared } },
  });
  const view = changeConfirmation(plan);
  const html = confirmationPage({ ...view, expiresAt: plan.expiresAt, csrf: "fixture", tool: "jira_comment_prepare" });
  expect(view.comment?.document).toEqual(prepared.adf);
  expect(html).toContain('<section class="comment-preview" aria-label="Vista previa del comentario"><h3>Informe</h3><table>');
  expect(html).toContain("<th><p>Caso</p></th><th><p>Resultado</p></th>");
  expect(html).toContain("<td><p><strong>Correcto</strong></p></td>");
  expect(html).toContain("<ul><li><p>Revisar la tabla.</p></li><li><p>Revisar el código.</p></li></ul>");
  expect(html).toContain("<pre><code>a &lt; b &amp;&amp; b &gt; c</code></pre></section>");
  expect(html).not.toMatch(/### Informe|\| --- \| --- \||```text|• Revisar la tabla\./);
  expect(html.indexOf("Texto que se publicará:")).toBeLessThan(html.indexOf("<h3>Informe</h3>"));
  expect(html.indexOf("</pre></section>")).toBeLessThan(html.indexOf("Menciones:"));
});

it("[7.3] safely renders bound mention labels and inert links in the comment preview", () => {
  const markdown = 'Ana, revisa [esto](https://example.invalid/path) y `</code><script>`.';
  const mentions = [{ start: 0, end: 3, accountId: "person:1", displayName: "Ana <QA>" }];
  const plan = planFixture({ kind: "comment", audience: "internal", commentFormat: "markdown", commentText: markdown, mentions });
  const view = changeConfirmation(plan);
  const html = confirmationPage({ ...view, expiresAt: plan.expiresAt, csrf: "fixture", tool: "jira_comment_prepare" });
  expect(html).toContain('<span class="comment-mention">@Ana &lt;QA&gt;</span>');
  expect(html).toContain('<span class="comment-link" title="https://example.invalid/path">esto</span>');
  expect(html).toContain("<code>&lt;/code&gt;&lt;script&gt;</code>");
  expect(html).not.toMatch(/<script|href="https:\/\/example\.invalid\/path/);
});

it.each([ ["confirmed", "Cambio confirmado"], ["rejected", "Cambio rechazado"], ["closed", "Esta propuesta ya no se puede confirmar"], ["invalid", "Solicitud no válida"] ] as const)("[7.3] escapes details in a %s notice", (kind, title) => {
  const html = confirmationNotice(kind, '<script>"&</script>');
  expect(html).toContain(title);
  expect(html).toContain("&lt;script&gt;&quot;&amp;&lt;/script&gt;");
  expect(html).not.toMatch(/<script|<form/);
});
