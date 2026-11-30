import { rm } from "node:fs/promises";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConfirmationServer } from "../../src/confirmation/server.js";
import { ChangeStore } from "../../src/state/store.js";
import { changeFixture } from "../change-fixtures.js";
import { toolHarness } from "../harness.js";
import { json } from "../helpers.js";

beforeEach(() => vi.stubEnv("IK_TEST_WORK", "synthetic-token"));
afterEach(() => vi.unstubAllEnvs());

it.each([
  ["comment_prepare", "once", "Contenido sintético"],
  ["issue_update_prepare", "once", "Resumen sintético"],
  ["transition_prepare", "once", "In Progress → Hecho → Hecho"],
  ["attachment_upload_prepare", "once", "archivo.txt"],
  ["comment_prepare", "reject", "Contenido sintético"],
  ["comment_prepare", "unavailable", ""],
  ["comment_prepare", "denied", ""],
] as const)("[7.3] gates %s on the browser decision (%s)", async (tool, decision, visible) => {
  const f = await changeFixture();
  let opened = 0;
  let displayed = "";
  let posted: Promise<Response> | undefined;
  let noticesAtOpen = 0;
  const confirmation = new ConfirmationServer({ open: async (launch) => {
    opened++;
    noticesAtOpen = harness.synthetic.mock.calls.length;
    if (decision === "unavailable") return false;
    const origin = new URL(launch).origin;
    const redirect = await fetch(launch, { redirect: "manual" });
    const cookie = redirect.headers.get("set-cookie")!.split(";")[0]!;
    const view = origin + redirect.headers.get("location");
    displayed = await (await fetch(view, { headers: { cookie } })).text();
    const input = (name: string) => new RegExp(`name="${name}" value="([\\w-]+)"`).exec(displayed)![1]!;
    posted = fetch(`${view}/decision`, { method: "POST", headers: { cookie, origin }, body: new URLSearchParams({ csrf: input("csrf"), hash: input("hash"), decision }) });
    const response = await posted;
    await response.text();
    return true;
  } });
  const harness = await toolHarness(f.service, { http: f.http, data: f.data, confirmation });
  const denied = new Error("native refusal");
  if (decision === "denied") harness.assert.mockImplementation(async (request) => {
    if ((request as { action?: string }).action === "jira.write") throw denied;
  });
  try {
    const input = tool === "issue_update_prepare" ? { fields: { summary: visible } }
      : tool === "transition_prepare" ? { transitionId: "31" }
      : tool === "attachment_upload_prepare" ? { audience: "ticket", files: [await f.source()] }
      : { audience: "ticket", text: "Contenido sintético" };
    const run = () => harness.invoke(tool, { account: "work", issueKey: f.remote.key, expectedUpdated: f.remote.fields.updated, ...input });
    if (decision === "denied") await expect(run()).rejects.toBe(denied);
    else {
      const result = await run();
      if (decision === "once") {
        expect(result).toMatchObject({ ok: true, data: { state: "applied" } });
        expect(result.data).not.toHaveProperty("review");
      } else expect(result).toMatchObject({ ok: false, error: { code: decision === "reject" ? "CONFIRMATION_REJECTED" : "CONFIRMATION_UNAVAILABLE" } });
    }
    expect(opened).toBe(decision === "denied" ? 0 : 1);
    if (decision === "denied") expect(harness.synthetic).not.toHaveBeenCalled();
    else {
      expect(noticesAtOpen).toBe(1);
      expect(harness.synthetic).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
        sessionID: "session-1", description: "Cambio pendiente de revisión en el navegador.", resume: false,
        text: expect.stringContaining("No hace falta responder en el chat"),
      }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    }
    expect(f.ledger).toHaveLength(decision === "once" ? 1 : 0);
    if (decision === "once" || decision === "reject") {
      expect(displayed).toContain(visible);
      expect((await posted)?.status).toBe(200);
    }
    const store = new ChangeStore(f.data);
    try { expect(store.countByState()[decision === "once" ? "applied" : "failed"]).toBe(1); } finally { store.close(); }
  } finally { confirmation.close(); await harness.close(); await f.close(); await rm(f.root, { recursive: true, force: true }); }
});

it("[7.3] returns a closed page instead of recording a decision when the ticket changes just before Confirm", async () => {
  const f = await changeFixture();
  let status: number | undefined;
  let notice: string | undefined;
  const confirmation = new ConfirmationServer({ open: async (launch) => {
    const origin = new URL(launch).origin;
    const redirect = await fetch(launch, { redirect: "manual" });
    const cookie = redirect.headers.get("set-cookie")!.split(";")[0]!;
    const view = origin + redirect.headers.get("location");
    const page = await (await fetch(view, { headers: { cookie } })).text();
    const input = (name: string) => new RegExp(`name="${name}" value="([\\w-]+)"`).exec(page)![1]!;
    f.remote.fields.labels.push("edicion-externa");
    f.remote.fields.updated = new Date(Date.parse(f.remote.fields.updated) + 1000).toISOString();
    const response = await fetch(`${view}/decision`, { method: "POST", headers: { cookie, origin }, body: new URLSearchParams({ csrf: input("csrf"), hash: input("hash"), decision: "once" }) });
    status = response.status;
    notice = await response.text();
    return true;
  } });
  const harness = await toolHarness(f.service, { http: f.http, data: f.data, confirmation });
  try {
    const result = await harness.invoke("issue_update_prepare", { account: "work", issueKey: f.remote.key, expectedUpdated: f.remote.fields.updated, update: { labels: [{ add: "no-enviar" }] } });
    expect(result).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    await vi.waitFor(() => expect(notice).toContain("Esta propuesta ya no se puede confirmar"));
    expect(notice).toContain("El ticket cambió después de preparar la propuesta. No se aplicó ningún cambio de esta propuesta.");
    expect(status).toBe(410);
    expect(f.ledger).toHaveLength(0);
    expect(f.remote.fields.labels).not.toContain("no-enviar");
  } finally { confirmation.close(); await harness.close(); await f.close(); await rm(f.root, { recursive: true, force: true }); }
});

it("[7.2] withdraws the exact pending native request when cancelled before the browser opens", async () => {
  const f = await changeFixture();
  const abort = new AbortController();
  const open = vi.fn(async () => true);
  const confirmation = new ConfirmationServer({ open });
  const harness = await toolHarness(f.service, { http: f.http, data: f.data, confirmation });
  let resource = "";
  let started!: () => void;
  const pending = new Promise<void>((resolve) => { started = resolve; });
  harness.assert.mockImplementation(async (request) => {
    const { action, resources } = request as { action: string; resources: string[] };
    if (action !== "jira.write") return;
    resource = resources[0]!;
    started();
    await new Promise<void>(() => {});
  });
  harness.list.mockImplementation(async () => [
    { id: "other", action: "jira.write", resources: ["other"] },
    { id: "mine", action: "jira.write", resources: [resource] },
  ]);
  try {
    const call = harness.invoke("comment_prepare", { account: "work", issueKey: f.remote.key, expectedUpdated: f.remote.fields.updated, audience: "ticket", text: "Contenido sintético" }, abort.signal);
    const rejected = expect(call).rejects.toMatchObject({ name: "AbortError" });
    await pending;
    abort.abort();
    await rejected;
    expect(harness.reply).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ requestID: "mine", decision: "reject" }));
    expect(harness.synthetic).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(f.ledger).toHaveLength(0);
  } finally { confirmation.close(); await harness.close(); await f.close(); await rm(f.root, { recursive: true, force: true }); }
});

it.each(["once", "reject"] as const)("[7.3] requires a valid resolution before offering a final transition (%s)", async (decision) => {
  const f = await changeFixture();
  const original = f.fetcher.getMockImplementation()!;
  f.fetcher.mockImplementation(async (url, init) => {
    const response = await original(url, init!);
    if (init?.method === "POST" || !new URL(String(url)).pathname.endsWith("/transitions")) return response;
    const data = await response.json() as { transitions: Array<{ fields: Record<string, unknown> }> };
    for (const transition of data.transitions) transition.fields.resolution = {
      name: "Resolución", required: true, schema: { type: "resolution" }, operations: ["set"], allowedValues: [{ id: "1", name: "Resuelto" }],
    };
    return json(data);
  });
  let opened = 0;
  let displayed = "";
  const confirmation = new ConfirmationServer({ open: async (launch) => {
    opened++;
    const origin = new URL(launch).origin;
    const redirect = await fetch(launch, { redirect: "manual" });
    const cookie = redirect.headers.get("set-cookie")!.split(";")[0]!;
    const view = origin + redirect.headers.get("location");
    displayed = await (await fetch(view, { headers: { cookie } })).text();
    const input = (name: string) => new RegExp(`name="${name}" value="([\\w-]+)"`).exec(displayed)![1]!;
    const response = await fetch(`${view}/decision`, { method: "POST", headers: { cookie, origin }, body: new URLSearchParams({ csrf: input("csrf"), hash: input("hash"), decision }) });
    await response.text();
    return response.ok;
  } });
  const harness = await toolHarness(f.service, { http: f.http, data: f.data, confirmation });
  try {
    const ticket = { account: "work", issueKey: f.remote.key };
    const metadata = await harness.invoke("transitions_list", ticket);
    expect(metadata).toMatchObject({ ok: true, data: { transitions: [expect.objectContaining({ fields: expect.arrayContaining([expect.objectContaining({ id: "resolution", required: true, allowedIds: ["1"] })]) })] } });
    const input = { ...ticket, expectedUpdated: f.remote.fields.updated, transitionId: "31" };
    for (const fields of [undefined, { resolution: { id: "999" } }]) {
      expect(await harness.invoke("transition_prepare", { ...input, ...(fields ? { fields } : {}) })).toMatchObject({ ok: false, error: { code: "VALIDATION_FAILED" } });
    }
    expect(opened).toBe(0);
    expect(f.ledger).toHaveLength(0);
    expect(harness.assert.mock.calls.map(([request]) => request)).not.toContainEqual(expect.objectContaining({ action: "jira.write" }));

    const fields = { resolution: { id: "1" } };
    const result = await harness.invoke("transition_prepare", { ...input, fields });
    expect(opened).toBe(1);
    expect(displayed).toContain("In Progress → Hecho → Hecho");
    expect(displayed).toMatch(/<td>resolution<\/td>\s*<td>null<\/td>\s*<td><code>\{&quot;id&quot;:&quot;1&quot;,&quot;name&quot;:&quot;Resuelto&quot;\}<\/code><\/td>/);
    if (decision === "once") {
      expect(result).toMatchObject({ ok: true, data: { state: "applied" } });
      expect(f.ledger).toHaveLength(1);
      expect(f.ledger[0]?.body).toMatchObject({ transition: { id: "31" }, fields });
      expect(f.ledger[0]?.body).toHaveProperty("fields.resolution", { id: "1" });
      expect(f.remote.fields.status.id).toBe("4");
    } else {
      expect(result).toMatchObject({ ok: false, error: { code: "CONFIRMATION_REJECTED" } });
      expect(f.ledger).toHaveLength(0);
      expect(f.remote.fields.status.id).toBe("3");
    }
  } finally { confirmation.close(); await harness.close(); await f.close(); await rm(f.root, { recursive: true, force: true }); }
});

it.each([
  ["updated timestamp", "CONFLICT"], ["transition origin", "CONFLICT"], ["expiry", "PROPOSAL_EXPIRED"],
] as const)("[7.3] closes the pending page on %s without sending", async (cause, code) => {
  const f = await changeFixture();
  let now = Date.now();
  let launch: string | undefined;
  const confirmation = new ConfirmationServer({ now: () => now, open: async (url) => {
    launch = url;
    if (cause === "updated timestamp") f.remote.fields.updated = new Date(Date.parse(f.remote.fields.updated) + 1000).toISOString();
    else if (cause === "transition origin") f.remote.fields.status.id = "8";
    else now += 24 * 60 * 60 * 1000;
    return true;
  } });
  const harness = await toolHarness(f.service, { http: f.http, data: f.data, confirmation });
  try {
    const input = { account: "work", issueKey: f.remote.key, expectedUpdated: f.remote.fields.updated };
    const result = cause === "transition origin"
      ? await harness.invoke("transition_prepare", { ...input, transitionId: "31" })
      : await harness.invoke("comment_prepare", { ...input, audience: "ticket", text: "Contenido sintético" });
    expect(result).toMatchObject({ ok: false, error: { code } });
    if (cause === "transition origin") expect(result).toMatchObject({ error: { message: expect.stringContaining("estado de origen") } });
    expect(launch).toBeDefined();
    await expect(fetch(launch!)).rejects.toThrow();
    expect(f.ledger).toHaveLength(0);
  } finally { confirmation.close(); await harness.close(); await f.close(); await rm(f.root, { recursive: true, force: true }); }
});
