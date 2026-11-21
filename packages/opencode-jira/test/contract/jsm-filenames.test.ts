import { rm } from "node:fs/promises";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { changeConfirmation } from "../../src/core/confirmation.js";
import { JiraChangeAdapter } from "../../src/jira/changes.js";
import { JiraPreparation } from "../../src/jira/preparation.js";
import { ChangeApplication } from "../../src/state/application.js";
import { verifyRecorded } from "../../src/state/operator.js";
import { changeFixture } from "../change-fixtures.js";

const fixtures: Awaited<ReturnType<typeof changeFixture>>[] = [];
beforeEach(() => vi.stubEnv("IK_TEST_WORK", "synthetic-token"));
afterEach(async () => {
  for (const f of fixtures.splice(0)) { await f.close(); await rm(f.root, { recursive: true, force: true }); }
  vi.unstubAllEnvs();
});

async function fixture() {
  const f = await changeFixture();
  fixtures.push(f);
  f.faults.jsmRename = true;
  return f;
}

it.each(["exact suffix", "unrelated suffix", "wrong bytes"] as const)("[7.3] verifies JSM published names and bytes (%s)", async (mode) => {
  const f = await fixture();
  f.faults.foreignJsmSuffix = mode === "unrelated suffix";
  f.faults.wrongHash = mode === "wrong bytes";
  const plan = await f.prepare("attachment_upload_prepare", { audience: "public", files: [await f.source("primero.txt"), await f.source("segundo.txt")], comment: "Contenido sintético" });
  expect(changeConfirmation(plan).text).toContain("UUID de la carga temporal");
  const result = await f.harness.invoke("change_apply", { proposalId: plan.id });
  const saved = await f.saved(plan);
  expect(f.ledger).toHaveLength(3);
  if (mode === "exact suffix") {
    expect(result.data.state).toBe("applied");
    const names = ["primero", "segundo"].map((name, i) => `${name} (${saved.receipts[`file-${i + 1}`]!.temporaryAttachmentIds[0]}).txt`);
    expect(saved.receipts.publish).toMatchObject({ publishedNames: names, publicationBodyHash: expect.stringMatching(/^[a-f0-9]{64}$/), verifiedAt: expect.any(String) });
  } else {
    expect(saved.execution.state).toBe("unknown");
    expect(saved.receipts.publish?.verifiedAt).toBeUndefined();
    if (mode === "unrelated suffix") expect(saved.receipts.publish?.publicationBodyHash).toBeUndefined();
  }
});

it("[7.3] reconciles a legacy JSM receipt only after explicit approval and without resending", async () => {
  const f = await fixture();
  const authorizeDownload = vi.fn(async () => {});
  const adapter = new JiraChangeAdapter(() => f.c, f.http, async () => {}, { data: f.data, authorizeDownload });
  const preparation = new JiraPreparation(f.c, f.http, f.location, async () => {});
  const application = new ChangeApplication({ validate: adapter.validate.bind(adapter), send: adapter.send.bind(adapter), verify: adapter.verify.bind(adapter), confirm: async () => {} }, { data: f.data });
  const context = { sessionID: "session-1", signal: new AbortController().signal, resolve: async () => ({ sessionID: "session-1", locationID: "a".repeat(64) }) };
  const source = await f.source("instrucciones.txt");
  const { plan } = await application.prepareGenerated(async (store, ctx) => {
    const plan = await preparation.prepare("upload", { account: "work", issueKey: f.remote.key, expectedUpdated: f.remote.fields.updated, audience: "public", files: [source], comment: "Contenido sintético" }, store, ctx, async () => {});
    delete (plan.payload as { upload: { jsmFilenameSuffix?: boolean } }).upload.jsmFilenameSuffix;
    return plan;
  }, context);
  const sent = await application.apply(plan.id, context);
  expect(sent.execution.state).toBe("unknown");
  expect(sent.receipts.publish?.publicationBodyHash).toBeUndefined();
  expect(f.ledger).toHaveLength(2);

  const options = { data: f.data, fetcher: f.fetcher, authorizeDownload };
  expect((await verifyRecorded(plan.id, f.c, options)).state).toBe("unknown");
  const rename = { from: "instrucciones.txt", to: `instrucciones (${sent.receipts["file-1"]!.temporaryAttachmentIds[0]}).txt` };
  const authorizeJsmRename = vi.fn(async () => false);
  expect((await verifyRecorded(plan.id, f.c, { ...options, authorizeJsmRename })).state).toBe("unknown");
  expect(authorizeJsmRename).toHaveBeenLastCalledWith(expect.objectContaining({ id: plan.id }), [rename]);
  authorizeJsmRename.mockResolvedValue(true);
  expect((await verifyRecorded(plan.id, f.c, { ...options, authorizeJsmRename })).state).toBe("applied");
  expect((await f.saved(plan)).receipts.publish).toMatchObject({ publishedNames: [rename.to], publicationBodyHash: expect.stringMatching(/^[a-f0-9]{64}$/), verifiedAt: expect.any(String) });
  expect(f.ledger).toHaveLength(2);
});
