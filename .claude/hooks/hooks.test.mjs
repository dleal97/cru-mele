// Tests de los hooks con el runner nativo de Node (sin dependencias):
//   node --test .claude/hooks/*.test.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { touchesEnvFile } from "./block-env.mjs";
import { buildLogLine, estimateTokens } from "./log-prompt.mjs";
import { isFormattable } from "./format-edited.mjs";

const hook = (name) => join(import.meta.dirname, name);
const run = (name, event) =>
  spawnSync(process.execPath, [hook(name)], { input: JSON.stringify(event), encoding: "utf8" });

describe("block-env", () => {
  const blocked = [
    { file_path: ".env" },
    { file_path: "/repo/.env.local" },
    { file_path: "C:\\repo\\.env.production" },
    { command: "cat .env" },
    { command: "grep KEY .env.test | head" },
    { pattern: ".env*" },
  ];
  const allowed = [
    { file_path: ".env.example" },
    { file_path: "src/env.ts" },
    { command: "cp .env.example .env.example.bak" },
    { command: "echo environment" },
    { file_path: "docs/.envoy.md" },
  ];

  for (const input of blocked) {
    it(`bloquea ${JSON.stringify(input)}`, () => assert.equal(touchesEnvFile(input), true));
  }
  for (const input of allowed) {
    it(`permite ${JSON.stringify(input)}`, () => assert.equal(touchesEnvFile(input), false));
  }

  it("como script devuelve deny con el motivo «Fichero no permitido»", () => {
    const result = run("block-env.mjs", { tool_name: "Read", tool_input: { file_path: ".env" } });
    const output = JSON.parse(result.stdout);
    assert.equal(output.hookSpecificOutput.permissionDecision, "deny");
    assert.equal(output.hookSpecificOutput.permissionDecisionReason, "Fichero no permitido");
  });

  it("como script no escribe nada si la ruta está permitida", () => {
    const result = run("block-env.mjs", {
      tool_name: "Read",
      tool_input: { file_path: "README.md" },
    });
    assert.equal(result.stdout, "");
    assert.equal(result.status, 0);
  });
});

describe("log-prompt", () => {
  it("estima ~4 caracteres por token", () => {
    assert.equal(estimateTokens(""), 0);
    assert.equal(estimateTokens("hola"), 1);
    assert.equal(estimateTokens("a".repeat(41)), 11);
  });

  it("genera una línea JSON con fecha, tokens y vista previa en una línea", () => {
    const line = JSON.parse(buildLogLine("Hola\n\nmundo", new Date("2026-12-09T18:00:00Z")));
    assert.deepEqual(line, {
      at: "2026-12-09T18:00:00.000Z",
      estimatedTokens: 3,
      chars: 11,
      preview: "Hola mundo",
    });
  });

  it("como script añade una línea al log del proyecto", () => {
    const cwd = mkdtempSync(join(tmpdir(), "mele-hook-"));
    run("log-prompt.mjs", { prompt: "uno", cwd });
    run("log-prompt.mjs", { prompt: "dos", cwd });
    const lines = readFileSync(join(cwd, ".claude", "logs", "prompts.log"), "utf8")
      .trim()
      .split("\n");
    assert.equal(lines.length, 2);
    assert.equal(JSON.parse(lines[1]).preview, "dos");
  });
});

describe("format-edited", () => {
  it("solo formatea extensiones de código y docs", () => {
    assert.equal(isFormattable("src/app/page.tsx"), true);
    assert.equal(isFormattable("README.md"), true);
    assert.equal(isFormattable("public/logo.png"), false);
    assert.equal(isFormattable(undefined), false);
  });
});
