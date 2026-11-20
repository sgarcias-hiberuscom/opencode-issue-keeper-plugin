import { rm } from "node:fs/promises";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConfirmationServer } from "../../src/confirmation/server.js";
import { ChangeStore } from "../../src/state/store.js";
import { changeFixture } from "../change-fixtures.js";
import { toolHarness } from "../harness.js";

beforeEach(() => vi.stubEnv("IK_TEST_WORK", "synthetic-token"));
afterEach(() => vi.unstubAllEnvs());

it.each([
  ["comment_prepare", "once", "Contenido sintético"],
  ["issue_update_prepare", "once", "Resumen sintético"],
  ["transition_prepare", "once", "Hecho → Hecho"],
  ["attachment_upload_prepare", "once", "archivo.txt"],
  ["comment_prepare", "reject", "Contenido sintético"],
  ["comment_prepare", "unavailable", ""],
  ["comment_prepare", "denied", ""],
] as const)("[7.3] gates %s on the browser decision (%s)", async (tool, decision, visible) => {
  const f = await changeFixture();
  let opened = 0;
  let displayed = "";
  let posted: Promise<Response> | undefined;
  const confirmation = new ConfirmationServer({ open: async (launch) => {
    opened++;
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
    expect(f.ledger).toHaveLength(decision === "once" ? 1 : 0);
    if (decision === "once" || decision === "reject") {
      expect(displayed).toContain(visible);
      expect((await posted)?.status).toBe(200);
    }
    const store = new ChangeStore(f.data);
    try { expect(store.countByState()[decision === "once" ? "applied" : "failed"]).toBe(1); } finally { store.close(); }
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
    expect(open).not.toHaveBeenCalled();
    expect(f.ledger).toHaveLength(0);
  } finally { confirmation.close(); await harness.close(); await f.close(); await rm(f.root, { recursive: true, force: true }); }
});

it.each(["CONFLICT", "PROPOSAL_EXPIRED"] as const)("[7.3] closes the pending page on %s without sending", async (code) => {
  const f = await changeFixture();
  let now = Date.now();
  let launch: string | undefined;
  const confirmation = new ConfirmationServer({ now: () => now, open: async (url) => {
    launch = url;
    if (code === "CONFLICT") f.remote.fields.updated = new Date(Date.parse(f.remote.fields.updated) + 1000).toISOString();
    else now += 24 * 60 * 60 * 1000;
    return true;
  } });
  const harness = await toolHarness(f.service, { http: f.http, data: f.data, confirmation });
  try {
    const result = await harness.invoke("comment_prepare", { account: "work", issueKey: f.remote.key, expectedUpdated: f.remote.fields.updated, audience: "ticket", text: "Contenido sintético" });
    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(launch).toBeDefined();
    await expect(fetch(launch!)).rejects.toThrow();
    expect(f.ledger).toHaveLength(0);
  } finally { confirmation.close(); await harness.close(); await f.close(); await rm(f.root, { recursive: true, force: true }); }
});
