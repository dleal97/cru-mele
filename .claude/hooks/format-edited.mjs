#!/usr/bin/env node
// PostToolUse hook (Edit|Write): formatea con Prettier el fichero que el agente
// acaba de editar, para que el gate de formato no falle por detalles.
// Nunca bloquea: si Prettier no está instalado o falla, no hace nada.
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";

const FORMATTABLE = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".md", ".css"]);

/** true si el fichero tiene una extensión que Prettier debe formatear. */
export function isFormattable(filePath) {
  return typeof filePath === "string" && FORMATTABLE.has(extname(filePath));
}

function main() {
  let event;
  try {
    event = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return;
  }
  const filePath = event.tool_input?.file_path;
  if (!isFormattable(filePath) || !existsSync(filePath)) return;

  const cwd = event.cwd ?? process.cwd();
  const prettier = join(cwd, "node_modules", ".bin", "prettier");
  if (!existsSync(prettier)) return;
  spawnSync(prettier, ["--write", "--log-level", "silent", filePath], { cwd, stdio: "ignore" });
}

// Solo se ejecuta como script; al importarlo (tests) expone las funciones.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
