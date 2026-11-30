import type { Plugin } from "@opencode/plugin";
import { vi } from "vitest";
import { registerReads } from "../src/tools/reads.js";
import type { Service } from "../src/core/service.js";
import { ResultSchema } from "../src/core/results.js";
import { registerChanges } from "../src/tools/changes.js";
import type { HttpClient } from "../src/http.js";
import { ChangeRuntime } from "../src/state/runtime.js";
import { ConfirmationServer } from "../src/confirmation/server.js";

type Context = Parameters<Plugin.Plugin["setup"]>[0];
type Editor = Parameters<Parameters<Context["tool"]["transform"]>[0]>[0];
type Tool = Parameters<Editor["add"]>[0];
type Execution = Parameters<Tool["execute"]>[1];

export async function toolHarness(service: Service, changes?: { http: HttpClient; data: string; confirmation?: ConfirmationServer }) {
  const tools = new Map<string, Tool>();
  const assert = vi.fn(async (_: unknown) => {});
  const list = vi.fn(async (_: unknown): Promise<unknown[]> => []);
  const reply = vi.fn(async (_: unknown) => {});
  const session = vi.fn<() => Promise<{ id?: string; location: { directory: string } }>>(async () => ({ id: "session-1", location: { directory: service.location } }));
  const synthetic = vi.fn(async (_: unknown, _options?: unknown) => {});
  const ctx = {
    location: { directory: service.location }, options: service.config,
    permission: { assert, list, reply }, session: { get: session, synthetic },
    tool: { transform: async (callback: (editor: Editor) => void) => callback({
      list: () => [], get: () => undefined, update() {}, remove() {}, namespace() {},
      add(tool: Tool) { tools.set(tool.name, tool); },
    }) },
  } as unknown as Context;
  await registerReads(ctx, service);
  const runtime = changes ? new ChangeRuntime({ data: changes.data }) : undefined;
  let decision = "once";
  const confirmation = changes?.confirmation ?? (changes ? new ConfirmationServer({ open: async (launch) => {
    const first = await fetch(launch, { redirect: "manual" });
    const origin = new URL(launch).origin;
    const cookie = first.headers.get("set-cookie")!.split(";")[0]!;
    const view = origin + first.headers.get("location");
    const html = await (await fetch(view, { headers: { cookie } })).text();
    const input = (name: string) => new RegExp(`name="${name}" value="([\\w-]+)"`).exec(html)![1]!;
    const response = await fetch(`${view}/decision`, { method: "POST", headers: { cookie, origin }, body: new URLSearchParams({ csrf: input("csrf"), hash: input("hash"), decision }) });
    await response.text();
    return response.ok;
  } }) : undefined);
  if (changes && runtime && confirmation) {
    if (!changes.confirmation) runtime.prepareAndApply = runtime.prepareGenerated.bind(runtime);
    await registerChanges(ctx, service, changes.http, runtime, { data: changes.data, confirmation });
  }
  async function invoke(name: string, input: unknown, signal = new AbortController().signal, sessionID = "session-1") {
    const context = { sessionID, agent: "build", messageID: "message-1", id: "tool-1", signal, progress: async () => {} } as unknown as Execution;
    const result = await tools.get(name)!.execute(input, context);
    const parsed = JSON.parse(String(result.content));
    ResultSchema.parse(parsed);
    return parsed;
  }
  return { tools, invoke, assert, list, reply, session, synthetic, ctx, decide: (value: "once" | "reject") => { decision = value; }, close: async () => { if (!changes?.confirmation) confirmation?.close(); await runtime?.close(); } };
}
