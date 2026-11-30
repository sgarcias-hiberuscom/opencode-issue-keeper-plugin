import { execFileSync } from "node:child_process";
import { chmod, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initProject } from "../../src/project-init.js";

describe("project initialization", () => {
  let location: string;
  let ignore: string;

  beforeEach(async () => {
    location = await mkdtemp("/tmp/opencode/jira-project-init-");
    ignore = join(location, ".gitignore");
    execFileSync("git", ["init", "-q"], { cwd: location });
    execFileSync("git", ["config", "--local", "core.excludesFile", "/dev/null"], { cwd: location });
  });

  afterEach(async () => { await rm(location, { recursive: true, force: true }); });

  it("appends missing rules to a group-writable .gitignore without changing its mode", async () => {
    const existing = "local.log\n/.issuekeeper/exports/";
    await writeFile(ignore, existing);
    await chmod(ignore, 0o664);

    expect(await initProject(location)).toContain("Se añadieron");
    const expected = `${existing}\n/.issuekeeper/downloads/\n`;
    expect(await readFile(ignore, "utf8")).toBe(expected);
    expect((await stat(ignore)).mode & 0o777).toBe(0o664);
    expect(await initProject(location)).toContain("No fue necesario cambiar");
    expect(await readFile(ignore, "utf8")).toBe(expected);
  });

  it("does not follow a .gitignore symlink", async () => {
    const target = join(location, "target");
    await writeFile(target, "local.log\n");
    await symlink(target, ignore);

    await expect(initProject(location)).rejects.toThrow("No se pudo actualizar .gitignore");
    expect(await readFile(target, "utf8")).toBe("local.log\n");
  });
});
