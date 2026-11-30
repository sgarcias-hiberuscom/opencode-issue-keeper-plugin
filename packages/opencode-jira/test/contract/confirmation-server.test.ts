import { get } from "node:http";
import { afterEach, expect, it, vi } from "vitest";
import { ConfirmationServer } from "../../src/confirmation/server.js";
import { changeConfirmation } from "../../src/core/confirmation.js";
import { TicketChangedError } from "../../src/errors.js";
import { planFixture } from "../state-fixtures.js";

const servers: ConfirmationServer[] = [];
afterEach(() => { for (const server of servers.splice(0)) server.close(); });
const plan = planFixture();
const confirmation = changeConfirmation(plan);
const startTime = Date.parse(plan.createdAt);
function fixture(ports: ConstructorParameters<typeof ConfirmationServer>[0] = {}) {
  let onOpen!: (url: string) => void;
  const opened = new Promise<string>((resolve) => { onOpen = resolve; });
  const server = new ConfirmationServer({ now: () => startTime, open: async (url) => { onOpen(url); return true; }, ...ports });
  servers.push(server);
  const abort = new AbortController();
  const request = (validate = async () => {}) => server.request({ confirmation, expiresAt: plan.expiresAt, tool: "jira_issue_update_prepare", signal: abort.signal, validate });
  return { server, request, abort, opened };
}

it("[7.3] consumes a launch link once and accepts only an origin-bound explicit decision", async () => {
  const f = fixture();
  const pending = f.request();
  await expect(f.opened).resolves.toMatch(/^http:\/\/127\.0\.0\.1:/);
  const launch = await f.opened;
  const origin = new URL(launch).origin;
  const wrongHost = new Promise<number | undefined>((resolve, reject) => {
    get(launch, { headers: { Host: "other.invalid" } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    }).on("error", reject);
  });
  await expect(wrongHost).resolves.toBe(403);
  const redeemed = await fetch(launch, { redirect: "manual" });
  expect(redeemed.status).toBe(303);
  expect(redeemed.headers.get("set-cookie")).toMatch(/; HttpOnly; SameSite=Strict; Path=\/; Max-Age=645$/);
  const cookie = redeemed.headers.get("set-cookie")!.split(";")[0]!;
  const view = origin + redeemed.headers.get("location");
  expect((await fetch(launch, { redirect: "manual" })).status).toBe(404);
  expect((await fetch(view)).status).toBe(403);
  const page = await fetch(view, { headers: { cookie } });
  expect(page.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  expect(page.headers.get("cache-control")).toBe("no-store");
  const html = await page.text();
  expect(html).toContain("<h2>Confirmar cambio en Jira</h2>");
  const csrf = /name="csrf" value="([\w-]+)"/.exec(html)![1]!;
  const body = new URLSearchParams({ csrf, hash: confirmation.payloadHash, decision: "once" });
  const post = (headers: Record<string, string>, fields: URLSearchParams = body) => fetch(`${view}/decision`, { method: "POST", headers, body: fields });
  for (const headers of [{ cookie }, { cookie, origin: "https://other.invalid" }, { cookie, origin: "null", "sec-fetch-site": "cross-site" }, { origin }]) {
    expect((await post(headers as Record<string, string>)).status).toBe(403);
  }
  for (const key of ["csrf", "hash"]) {
    const wrong = new URLSearchParams(body); wrong.set(key, "bad");
    expect((await post({ cookie, origin }, wrong)).status).toBe(403);
  }
  expect((await post({ cookie, origin }, new URLSearchParams({ csrf: "x".repeat(4096) }))).status).toBe(400);
  const result = await post({ cookie, origin: "null", "sec-fetch-site": "same-origin" });
  expect(result.status).toBe(200);
  expect(await result.text()).toContain("Cambio confirmado");
  await expect(pending).resolves.toBe("once");
  await expect(fetch(view, { headers: { cookie } })).rejects.toThrow();
});

it("[7.3] closes on abort and surfaces an opener failure without waiting for expiry", async () => {
  const f = fixture();
  const pending = f.request();
  const launch = await f.opened;
  f.abort.abort();
  await expect(pending).resolves.toBe("aborted");
  await expect(fetch(launch)).rejects.toThrow();
  const unavailable = fixture({ open: async () => false });
  await expect(unavailable.request()).resolves.toBe("unavailable");
});

it("[7.3] closes on expiry and reports a validation failure without browser details", async () => {
  let now = startTime;
  const f = fixture({ now: () => now });
  const pending = f.request();
  const launch = await f.opened;
  now = Date.parse(plan.expiresAt);
  const result = await fetch(launch, { redirect: "manual" });
  expect(result.status).toBe(410);
  expect(await result.text()).toContain("Esta propuesta ya no se puede confirmar");
  await expect(pending).resolves.toBe("expired");
  const conflict = fixture();
  const validate = vi.fn(async () => { throw new Error("Conflicto"); });
  await expect(conflict.request(validate)).rejects.toThrow("Conflicto");
  expect(validate).toHaveBeenCalledOnce();
});

async function openView(launch: string) {
  const origin = new URL(launch).origin;
  const redirect = await fetch(launch, { redirect: "manual" });
  const cookie = redirect.headers.get("set-cookie")!.split(";")[0]!;
  const view = origin + redirect.headers.get("location");
  const html = await (await fetch(view, { headers: { cookie } })).text();
  const csrf = /name="csrf" value="([\w-]+)"/.exec(html)![1]!;
  const body = new URLSearchParams({ csrf, hash: confirmation.payloadHash, decision: "once" });
  const post = (headers: Record<string, string> = { cookie, origin }) => fetch(`${view}/decision`, { method: "POST", headers, body });
  return { view, cookie, origin, post };
}

it.each([false, true])("[7.3] preserves only the authenticated 410 notice after a conflict (prior effects: %s)", async (priorEffects) => {
  const f = fixture({ noticeMs: 2000 });
  const failure = new TicketChangedError(priorEffects);
  const pending = f.request(async () => { throw failure; });
  const outcome = pending.catch((error: unknown) => error);
  const browser = await openView(await f.opened);
  await vi.waitFor(async () => expect(await f.server.reopen(plan.id, async () => "unrelated")).toBe("absent"), { timeout: 1750 });
  expect((await fetch(browser.view)).status).toBe(403);
  expect((await browser.post({ cookie: browser.cookie, origin: "https://other.invalid" })).status).toBe(403);
  const response = await browser.post();
  expect(response.status).toBe(410);
  const html = await response.text();
  expect(html).toContain("Esta propuesta ya no se puede confirmar");
  expect(html).toContain("El ticket cambió después de preparar la propuesta.");
  expect(html).not.toContain("<form");
  if (priorEffects) {
    expect(html).toContain("No se envió ningún paso adicional.");
    expect(html).not.toContain("No se aplicó ningún cambio de esta propuesta.");
  } else expect(html).toContain("No se aplicó ningún cambio de esta propuesta.");
  expect(await outcome).toBe(failure);
  await expect(fetch(browser.view, { headers: { cookie: browser.cookie } })).rejects.toThrow();
});

it("[7.3] closes the notice listener when the browser never returns", async () => {
  const f = fixture({ noticeMs: 25 });
  const failure = new Error("Conflicto sintético");
  const outcome = f.request(async () => { throw failure; }).catch((error: unknown) => error);
  const browser = await openView(await f.opened);
  expect(await outcome).toBe(failure);
  await expect(browser.post()).rejects.toThrow();
});

it.each(["reload", "late confirmation"] as const)("[7.3] shows expiry without accepting a decision (%s)", async (action) => {
  let now = startTime;
  const f = fixture({ now: () => now, noticeMs: 2000 });
  const validate = vi.fn(async () => {});
  const pending = f.request(validate);
  const browser = await openView(await f.opened);
  now = Date.parse(plan.expiresAt);
  await vi.waitFor(async () => expect(await f.server.reopen(plan.id, async () => "unrelated")).toBe("absent"), { timeout: 1750 });
  expect((await fetch(browser.view)).status).toBe(403);
  const response = action === "reload" ? await fetch(browser.view, { headers: { cookie: browser.cookie } }) : await browser.post();
  expect(response.status).toBe(410);
  const html = await response.text();
  expect(html).toContain("Esta propuesta ya no se puede confirmar");
  expect(html).toContain("El plazo para confirmar ha caducado. No se registró ninguna decisión en esta página.");
  expect(html).not.toContain("<form");
  await expect(pending).resolves.toBe("expired");
  expect(validate).not.toHaveBeenCalled();
});

it("[7.3] checks the ticket again before recording a confirmation", async () => {
  const f = fixture();
  const failure = new Error("Conflicto al decidir");
  const verify = vi.fn(async () => { throw failure; });
  const outcome = f.request(verify).catch((error: unknown) => error);
  const browser = await openView(await f.opened);
  const response = await browser.post();
  expect(response.status).toBe(410);
  const html = await response.text();
  expect(html).toContain("Esta propuesta ya no se puede confirmar");
  expect(html).toContain("Consulta el resultado en OpenCode.");
  expect(html).not.toContain("Conflicto al decidir");
  expect(await outcome).toBe(failure);
  expect(verify).toHaveBeenCalledOnce();
});

it("[7.3] reopens the same scoped view and invalidates the first browser session", async () => {
  let firstLaunch!: (url: string) => void;
  let secondLaunch!: (url: string) => void;
  const firstUrl = new Promise<string>((resolve) => { firstLaunch = resolve; });
  const secondUrl = new Promise<string>((resolve) => { secondLaunch = resolve; });
  let launches = 0;
  const server = new ConfirmationServer({ open: async (url) => { (++launches === 1 ? firstLaunch : secondLaunch)(url); return true; } });
  servers.push(server);
  const pending = server.request({ confirmation, scope: "synthetic-scope", expiresAt: new Date(Date.now() + 10000).toISOString(), tool: "jira_issue_update_prepare", signal: new AbortController().signal, validate: async () => {} });
  async function redeem(launch: string) {
    const response = await fetch(launch, { redirect: "manual" });
    expect(response.status).toBe(303);
    return { view: new URL(response.headers.get("location")!, launch), cookie: response.headers.get("set-cookie")!.split(";")[0]! };
  }
  const first = await redeem(await firstUrl);
  expect(await server.reopen(plan.id, async () => "foreign-scope")).toBe("wrong-scope");
  expect(launches).toBe(1);
  expect(await server.reopen(plan.id, async () => "synthetic-scope")).toBe("opened");
  const second = await redeem(await secondUrl);
  expect((await fetch(first.view, { headers: { cookie: first.cookie } })).status).toBe(403);
  const html = await (await fetch(second.view, { headers: { cookie: second.cookie } })).text();
  expect(html).toContain(confirmation.payloadHash);
  const csrf = /name="csrf" value="([\w-]+)"/.exec(html)![1]!;
  const response = await fetch(`${second.view}/decision`, { method: "POST", headers: { cookie: second.cookie, origin: second.view.origin }, body: new URLSearchParams({ csrf, hash: confirmation.payloadHash, decision: "reject" }) });
  expect(response.status).toBe(200);
  await expect(pending).resolves.toBe("reject");
});
