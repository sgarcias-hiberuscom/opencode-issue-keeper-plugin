import { get } from "node:http";
import { afterEach, expect, it, vi } from "vitest";
import { ConfirmationServer } from "../../src/confirmation/server.js";
import { changeConfirmation } from "../../src/core/confirmation.js";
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
  expect(redeemed.headers.get("set-cookie")).toMatch(/; HttpOnly; SameSite=Strict; Path=\/; Max-Age=600$/);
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
  expect(await result.text()).toContain("Propuesta no pendiente");
  await expect(pending).resolves.toBe("expired");
  const conflict = fixture();
  const validate = vi.fn(async () => { throw new Error("Conflicto"); });
  await expect(conflict.request(validate)).rejects.toThrow("Conflicto");
  expect(validate).toHaveBeenCalledOnce();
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
