#!/usr/bin/env node
// PreToolUse hook: impide que el agente lea, escriba o busque en ficheros .env.
// .env.example sí está permitido porque no contiene secretos.
//
// Entrada: JSON del evento por stdin (tool_name, tool_input).
// Salida: si la herramienta toca un .env, un JSON con permissionDecision "deny"
// y el motivo "Fichero no permitido". En otro caso no escribe nada (permite).
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const REASON = "Fichero no permitido";

// Coincide con .env, .env.local, config/.env.test o el glob .env*, pero no con
// .env.example.
const ENV_FILE = /(^|[\s/\\'"=:])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s/\\'";|&)*])/;

/** Devuelve los textos del tool_input que pueden contener una ruta. */
export function candidatePaths(toolInput = {}) {
  return ["file_path", "path", "pattern", "glob", "command", "notebook_path"]
    .map((key) => toolInput[key])
    .filter((value) => typeof value === "string");
}

/** true si algún texto del tool_input apunta a un fichero .env protegido. */
export function touchesEnvFile(toolInput) {
  return candidatePaths(toolInput).some((text) => ENV_FILE.test(text));
}

function main() {
  let event;
  try {
    event = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return; // Entrada ilegible: no bloqueamos herramientas por un error del hook.
  }
  if (!touchesEnvFile(event.tool_input)) return;

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: REASON,
      },
    }),
  );
}

// Solo se ejecuta como script; al importarlo (tests) expone las funciones.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
