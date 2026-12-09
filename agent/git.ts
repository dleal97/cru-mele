import { execFileSync } from "node:child_process";

/** Git del proyecto: lo único que el host consulta para saber qué ha pasado. */
export const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trimEnd();

export type Snapshot = Map<string, string>;

/** Ficheros cambiados respecto al último commit, con un hash de su contenido. */
export function snapshot(cwd: string): Snapshot {
  const files = git(cwd, "status", "--porcelain", "--untracked-files=all")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3));
  const hash = (file: string) => {
    try {
      return git(cwd, "hash-object", "--", file);
    } catch {
      return "deleted";
    }
  };
  return new Map(files.map((file) => [file, hash(file)]));
}

/** Lo que ha cambiado desde `before`: lo que tocó el último rol, diga lo que diga. */
export function touchedSince(cwd: string, before: Snapshot): string[] {
  const now = snapshot(cwd);
  return [...new Set([...before.keys(), ...now.keys()])].filter(
    (file) => before.get(file) !== now.get(file),
  );
}

/** El commit lo hace el host, solo con los ficheros indicados. */
export function commit(cwd: string, files: string[], message: string): string {
  git(cwd, "add", "--", ...files);
  git(cwd, "commit", "-q", "-m", message);
  return git(cwd, "rev-parse", "--short", "HEAD");
}
