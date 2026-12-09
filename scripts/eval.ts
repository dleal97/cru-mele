/**
 * Evals de extremo a extremo con preguntas de referencia.
 *   pnpm eval
 * Ejecuta evals/golden.jsonl contra el modelo configurado con una fecha fija,
 * guarda el informe en evals/reports/ y sale con 1 si no llega al umbral.
 */
import "./load-env";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { answerQuestion } from "../src/ai/answer";
import { loadGoldenCases } from "../src/ai/evals/golden";
import { renderMarkdownReport } from "../src/ai/evals/report";
import { scoreCase, summarize, type CaseResult } from "../src/ai/evals/score";
import { SYSTEM_PROMPT_VERSION } from "../src/ai/prompts/system-prompt";
import { TOOLS_PROMPT_VERSION } from "../src/ai/prompts/tools-prompt";
import { readAiConfig } from "../src/ai/provider";
import { createAnswerDependencies } from "../src/ai/runtime";

const THRESHOLD = 0.8;
/** Fecha fija: el «próximo partido» esperado no cambia con el calendario real. */
const SIMULATED_NOW = new Date("2026-12-09T12:00:00+01:00");

async function main() {
  const config = readAiConfig();
  const deps = createAnswerDependencies(config, () => SIMULATED_NOW);
  const cases = loadGoldenCases();
  const results: CaseResult[] = [];
  const guardrailIds = new Set<string>();

  for (const [i, goldenCase] of cases.entries()) {
    let guardrail = false;
    const started = Date.now();
    const run = await answerQuestion({ message: goldenCase.question, history: [] }, deps, {
      onGuardrail: (event) => {
        if (event.layer === "input") guardrail = true;
      },
    }).then(
      (response) => ({ response }),
      (error: unknown) => ({ error: error instanceof Error ? error.message : String(error) }),
    );
    if (guardrail) guardrailIds.add(goldenCase.id);

    const result = scoreCase(goldenCase, { ...run, guardrail, durationMs: Date.now() - started });
    results.push(result);
    console.log(
      `[${i + 1}/${cases.length}] ${result.pass ? "✅" : "❌"} ${goldenCase.id} (${(result.durationMs / 1000).toFixed(1)} s)`,
    );
  }

  const summary = summarize(results, guardrailIds);
  const runAt = new Date();
  const report = renderMarkdownReport(
    {
      runAt,
      simulatedNow: SIMULATED_NOW,
      chatModel: config.chatModel,
      embeddingModel: config.embeddingModel,
      promptVersions: { sistema: SYSTEM_PROMPT_VERSION, herramientas: TOOLS_PROMPT_VERSION },
      threshold: THRESHOLD,
    },
    summary,
    results,
  );

  const dir = join(process.cwd(), "evals", "reports");
  const stamp = runAt.toISOString().replace(/[:.]/g, "-").slice(0, 19);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${stamp}.md`), report);
  writeFileSync(join(dir, `${stamp}.json`), JSON.stringify({ summary, results }, null, 2));

  console.log(
    `\nAcierto: ${summary.passed}/${summary.total} (${Math.round(summary.passRate * 100)} %)`,
  );
  console.log(`Informe: evals/reports/${stamp}.md`);
  process.exit(summary.passRate >= THRESHOLD ? 0 : 1);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
