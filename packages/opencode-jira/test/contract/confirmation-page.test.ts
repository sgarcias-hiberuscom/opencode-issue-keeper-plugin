import { expect, it } from "vitest";
import { confirmationNotice, confirmationPage } from "../../src/confirmation/page.js";
import { changeConfirmation } from "../../src/core/confirmation.js";
import { planFixture } from "../state-fixtures.js";

it("[7.3] renders inert Markdown and one explicit decision form", () => {
  const plan = planFixture({ payload: { expectedFields: { summary: { value: "x|y" } } } });
  const view = changeConfirmation(plan);
  const input = { ...view, text: `${view.text}\n<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n![image](https://external.invalid/image.png)\n\n<img src=x>`, expiresAt: plan.expiresAt, csrf: 'secret"<', tool: "jira_update_prepare" };
  const html = confirmationPage(input);
  expect(html).toBe(confirmationPage({ ...input }));
  expect(html).toContain("<h2>Confirmar cambio en Jira</h2>");
  expect(html).toContain("<table>");
  expect(html).toContain('<code>{&quot;value&quot;:&quot;x|y&quot;}</code>');
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toMatch(/<script|href="javascript:|<link|<img|@import|autofocus|## Confirmar/i);
  expect(html).toContain('<form method="post" action="/view/proposal-1/decision">');
  expect(html).toContain('name="decision" value="once">Confirmar');
  expect(html).toContain('name="decision" value="reject">Rechazar');
  expect(html).toContain('name="csrf" value="secret&quot;&lt;"');
  expect(html).toContain(`name="hash" value="${view.payloadHash}"`);
});

it.each([ ["confirmed", "Cambio confirmado"], ["rejected", "Cambio rechazado"], ["closed", "Propuesta no pendiente"], ["invalid", "Solicitud no válida"] ] as const)("[7.3] escapes details in a %s notice", (kind, title) => {
  const html = confirmationNotice(kind, '<script>"&</script>');
  expect(html).toContain(title);
  expect(html).toContain("&lt;script&gt;&quot;&amp;&lt;/script&gt;");
  expect(html).not.toMatch(/<script|<form/);
});
