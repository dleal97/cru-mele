#!/usr/bin/env node
// UserPromptSubmit hook: registra cada prompt con fecha, hora y una estimación
// de tokens en .claude/logs/prompts.log (ignorado por git).
//
// La estimación usa la regla habitual de ~4 caracteres por token: sirve para
// ver tendencias de consumo, no para facturar.
import { pathToFileURL } from "node:url";
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const CHARS_PER_TOKEN = 4;
const PREVIEW_CHARS = 60;

/** Estimación de tokens de un texto (mínimo 1 si no está vacío). */
export function estimateTokens(text) {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / CHARS_PER_TOKEN));
}

/** Construye una línea de log JSON para un prompt. */
export function buildLogLine(prompt, now = new Date()) {
  const singleLine = prompt.replace(/\s+/g, " ").trim();
  return JSON.stringify({
    at: now.toISOString(),
    estimatedTokens: estimateTokens(prompt),
    chars: prompt.length,
    preview: singleLine.slice(0, PREVIEW_CHARS),
  });
}

function main() {
  let event;
  try {
    event = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return;
  }
  const prompt = typeof event.prompt === "string" ? event.prompt : "";
  const logFile = join(event.cwd ?? process.cwd(), ".claude", "logs", "prompts.log");
  mkdirSync(dirname(logFile), { recursive: true });
  appendFileSync(logFile, `${buildLogLine(prompt)}\n`);
}

// Solo se ejecuta como script; al importarlo (tests) expone las funciones.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
