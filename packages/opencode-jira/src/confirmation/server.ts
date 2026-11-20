import { spawn } from "node:child_process";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { ChangeConfirmation } from "../core/confirmation.js";
import { confirmationNotice, confirmationPage } from "./page.js";

type Decision = "once" | "reject" | "expired" | "aborted" | "unavailable";
interface Request {
  confirmation: ChangeConfirmation; expiresAt: string; tool: string; signal: AbortSignal;
  validate: () => Promise<void>;
  scope?: string;
}
interface Ports { open: (url: string) => Promise<boolean>; now: () => number; random: (bytes: number) => Buffer }
interface Entry extends Request {
  launch?: string; session: string; csrf: string; until: number;
  finish: (decision: Decision, error?: { cause: unknown }) => void;
}

function openBrowser(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
    const timer = setTimeout(() => resolve(true), 3000);
    const finish = (ok: boolean) => { clearTimeout(timer); resolve(ok); };
    child.once("error", () => finish(false));
    child.once("exit", (code) => finish(code === 0));
    child.unref();
  });
}

function equal(candidate: string | null | undefined, expected: string): boolean {
  if (candidate == null) return false;
  const left = Buffer.from(candidate);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function reply(res: ServerResponse, code: number, html: string): void {
  res.writeHead(code, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
}

function form(req: IncomingMessage): Promise<URLSearchParams | undefined> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let bytes = 0;
    req.on("data", (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes <= 4096) chunks.push(chunk);
      else resolve(undefined);
    });
    req.on("end", () => resolve(bytes <= 4096 ? new URLSearchParams(Buffer.concat(chunks).toString("utf8")) : undefined));
    req.on("error", () => resolve(undefined));
    req.on("close", () => resolve(undefined));
  });
}

export class ConfirmationServer {
  private readonly ports: Ports;
  private readonly pending = new Map<string, Entry>();
  private readonly closedIds = new Set<string>();
  private listener?: { server: Server; origin: Promise<string> };
  private disposed = false;

  constructor(ports: Partial<Ports> = {}) {
    this.ports = { open: openBrowser, now: Date.now, random: randomBytes, ...ports };
  }

  request(input: Request): Promise<Decision> {
    if (input.signal.aborted || this.disposed) return Promise.resolve("aborted");
    const until = Date.parse(input.expiresAt);
    if (until <= this.ports.now()) return Promise.resolve("expired");
    const id = this.token(16);
    if (this.pending.has(id) || this.closedIds.has(id)) return Promise.resolve("unavailable");
    return new Promise((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout>;
      let expiry: ReturnType<typeof setTimeout>;
      const abort = () => entry.finish("aborted");
      const entry: Entry = { ...input, until, launch: this.token(32), session: this.token(32), csrf: this.token(32), finish: (decision, error) => {
        if (!this.pending.delete(id)) return;
        this.closedIds.add(id);
        clearTimeout(timer);
        clearTimeout(expiry);
        input.signal.removeEventListener("abort", abort);
        if (error) reject(error.cause); else resolve(decision);
        if (this.pending.size === 0) this.stop();
      } };
      const check = async () => {
        if (until <= this.ports.now()) return entry.finish("expired");
        try { await input.validate(); }
        catch (cause) { return entry.finish("aborted", { cause }); }
        if (this.pending.has(id)) schedule();
      };
      const schedule = () => { timer = setTimeout(() => void check(), 1000); };
      this.pending.set(id, entry);
      input.signal.addEventListener("abort", abort, { once: true });
      expiry = setTimeout(() => entry.finish("expired"), Math.max(0, until - this.ports.now()));
      schedule();
      this.launch(id, entry);
    });
  }

  async reopen(proposalId: string, resolveScope: () => Promise<string>): Promise<"opened" | "absent" | "wrong-scope"> {
    for (const [id, entry] of this.pending) {
      if (entry.confirmation.proposalId !== proposalId) continue;
      if (entry.scope !== await resolveScope()) return "wrong-scope";
      if (this.pending.get(id) !== entry || entry.until <= this.ports.now()) return "absent";
      entry.launch = this.token(32);
      entry.session = this.token(32);
      entry.csrf = this.token(32);
      this.launch(id, entry);
      return "opened";
    }
    return "absent";
  }

  private token(bytes: number): string { return this.ports.random(bytes).toString("base64url"); }

  private launch(id: string, entry: Entry): void {
    const token = entry.launch!;
    const current = () => this.pending.get(id) === entry && entry.launch === token;
    void this.start().then(async (origin) => {
      if (current() && !await this.ports.open(`${origin}/open/${id}?t=${token}`) && current()) entry.finish("unavailable");
    }).catch(() => { if (current()) entry.finish("unavailable"); });
  }

  close(): void {
    this.disposed = true;
    for (const entry of this.pending.values()) entry.finish("aborted");
    this.stop();
  }

  private start(): Promise<string> {
    if (this.listener) return this.listener.origin;
    const server = createServer({ requestTimeout: 5000, headersTimeout: 5000 }, (req, res) => {
      void this.handle(server, req, res).catch(() => {
        if (!res.headersSent) reply(res, 400, confirmationNotice("invalid", "Solicitud no válida."));
        else res.destroy();
      });
    });
    const origin = new Promise<string>((resolve, reject) => {
      server.once("error", reject);
      server.once("close", () => reject(new Error("Servidor de confirmación cerrado.")));
      server.listen(0, "127.0.0.1", () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`));
    });
    this.listener = { server, origin };
    return origin;
  }

  private stop(): void {
    const listener = this.listener;
    this.listener = undefined;
    this.closedIds.clear();
    listener?.server.close();
    listener?.server.closeIdleConnections();
  }

  private async handle(server: Server, req: IncomingMessage, res: ServerResponse): Promise<void> {
    res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    const invalid = (code: number) => reply(res, code, confirmationNotice("invalid", "Solicitud no válida."));
    const closed = () => reply(res, 410, confirmationNotice("closed", "La propuesta ya no espera una decisión."));
    const host = `127.0.0.1:${(server.address() as AddressInfo | null)?.port}`;
    const origin = `http://${host}`;
    if (req.headers.host !== host) return invalid(403);
    if (!req.url?.startsWith("/") || req.url.startsWith("//")) return invalid(404);
    const url = new URL(req.url, origin);
    const match = /^\/(open|view)\/([\w-]+)(\/decision)?$/.exec(url.pathname);
    if (!match) return invalid(404);
    const [, route, id, action] = match as unknown as [string, string, string, string | undefined];
    const entry = this.pending.get(id);
    if (!entry) return route === "view" && this.closedIds.has(id) ? closed() : invalid(404);
    if (entry.until <= this.ports.now()) { closed(); return entry.finish("expired"); }
    if (route === "open" && req.method === "GET" && !action) {
      if (!entry.launch || url.searchParams.getAll("t").length !== 1 || !equal(url.searchParams.get("t"), entry.launch)) return invalid(404);
      entry.launch = undefined;
      res.writeHead(303, { Location: `/view/${id}`, "Set-Cookie": `ik=${entry.session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.ceil((entry.until - this.ports.now()) / 1000)}` });
      res.end();
      return;
    }
    if (route !== "view") return invalid(404);
    const cookies = req.headers.cookie?.split(";").map((part) => part.trim()).filter((part) => part.startsWith("ik="));
    if (entry.launch || cookies?.length !== 1 || !equal(cookies[0]!.slice(3), entry.session)) return invalid(403);
    if (req.method === "GET" && !action) return reply(res, 200, confirmationPage({ ...entry.confirmation, expiresAt: entry.expiresAt, csrf: entry.csrf, tool: entry.tool, viewId: id }));
    if (req.method !== "POST" || !action) return invalid(404);
    const source = req.headers.origin;
    if (source !== origin && !((source === undefined || source === "null") && req.headers["sec-fetch-site"] === "same-origin")) return invalid(403);
    if (req.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded" || Number(req.headers["content-length"]) > 4096) return invalid(400);
    const fields = await form(req);
    if (this.pending.get(id) !== entry) return closed();
    if (entry.until <= this.ports.now()) { closed(); return entry.finish("expired"); }
    if (!fields || [...fields].length !== 3 || ["decision", "csrf", "hash"].some((name) => fields.getAll(name).length !== 1)) return invalid(400);
    if (!equal(fields.get("csrf"), entry.csrf) || !equal(fields.get("hash"), entry.confirmation.payloadHash)) return invalid(403);
    const decision = fields.get("decision");
    if (decision !== "once" && decision !== "reject") return invalid(400);
    reply(res, 200, decision === "once" ? confirmationNotice("confirmed", "La decisión se ha registrado. Consulta el resultado en OpenCode.") : confirmationNotice("rejected", "No se enviará el cambio."));
    entry.finish(decision);
  }
}
