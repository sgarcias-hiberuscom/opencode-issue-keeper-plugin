import { spawnSync } from "node:child_process";
import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { join } from "node:path";
import { safeRoot } from "./config.js";
import { defaults } from "./defaults.js";
import { secureDirectory } from "./files.js";

function unignoredDirectories(location: string, directories: readonly string[]): string[] {
  const git = (...args: string[]) => spawnSync("git", args, { cwd: location, encoding: "utf8" });
  const repo = git("rev-parse", "--is-inside-work-tree");
  if (repo.status !== 0 || repo.stdout.trim() !== "true") return [...directories];
  return directories.filter((directory) => {
    const result = git("check-ignore", "--quiet", "--no-index", "--", `${directory}/`);
    if (result.status === 0) return false;
    if (result.status === 1) return true;
    throw new Error("No se pudo comprobar qué carpetas ignora Git.");
  });
}

async function updateGitignore(location: string, directories: readonly string[]): Promise<boolean> {
  const missing = unignoredDirectories(location, directories);
  if (!missing.length) return false;
  try {
    const file = await open(join(location, ".gitignore"), constants.O_RDWR | constants.O_CREAT | constants.O_APPEND
      | constants.O_NOFOLLOW | constants.O_NONBLOCK, 0o644);
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.uid !== process.getuid?.() || stat.nlink !== 1) {
        throw new Error("unsafe .gitignore");
      }
      const text = await file.readFile("utf8");
      const rules = missing.map((directory) => `/${directory}/`);
      if (text.trimEnd().split(/\r?\n/).slice(-rules.length).join("\n") === rules.join("\n")) return false;
      const eol = text.includes("\r\n") ? "\r\n" : "\n";
      await file.appendFile(`${text && !text.endsWith("\n") ? eol : ""}${rules.join(eol)}${eol}`);
      return true;
    } finally { await file.close(); }
  } catch {
    throw new Error("No se pudo actualizar .gitignore; compruebe que sea un archivo normal de su usuario y que pueda escribir en él.");
  }
}

export async function initProject(location: string): Promise<string> {
  const { uploadRoots, downloadDir } = defaults.attachments;
  const directories = [...uploadRoots, downloadDir];
  for (const directory of directories) {
    const handle = await secureDirectory(safeRoot(directory, location), location, true);
    await handle.close();
  }
  const updated = await updateGitignore(location, directories);
  return `Carpetas de adjuntos preparadas: ${directories.join(", ")}.\n${updated
    ? "Se añadieron las reglas necesarias a .gitignore."
    : "No fue necesario cambiar .gitignore."}`;
}
