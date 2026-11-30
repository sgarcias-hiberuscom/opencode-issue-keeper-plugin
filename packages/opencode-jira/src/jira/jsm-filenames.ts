import { extname } from "node:path/posix";
import type { ChangePlan, StoredChange } from "../core/proposals.js";

export interface JsmFilenameChange { from: string; to: string }
export type JsmFilenameApproval = (plan: ChangePlan, renames: readonly JsmFilenameChange[]) => Promise<boolean>;

export function jsmTemporaryNames(plan: ChangePlan, progress?: StoredChange): ReadonlyMap<string, string> {
  const names = new Map<string, string>();
  if (!progress) return names;
  for (const step of plan.steps) {
    if (step.kind !== "temporary-upload" || step.fileRefs.length !== 1) continue;
    const receipt = progress.receipts[step.id];
    if (!receipt?.verifiedAt || receipt.temporaryAttachmentIds.length !== 1) continue;
    const id = receipt.temporaryAttachmentIds[0]!;
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) continue;
    const file = plan.files.find((item) => item.stagedRef === step.fileRefs[0]);
    if (!file) continue;
    const extension = extname(file.publishedName);
    const stem = file.publishedName.slice(0, file.publishedName.length - extension.length);
    names.set(file.stagedRef, `${stem} (${id})${extension}`);
  }
  return names;
}
