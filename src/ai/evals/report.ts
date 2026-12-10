import type { CaseResult, EvalSummary } from "./score";

export interface ReportMeta {
  runAt: Date;
  simulatedNow: Date;
  chatModel: string;
  embeddingModel: string;
  promptVersions: Record<string, string>;
  threshold: number;
}

const CATEGORY_NAMES: Record<string, string> = {
  rag: "RAG (fuente correcta)",
  tool: "Herramientas (dato exacto)",
  out_of_scope: "Fuera de ámbito (rechazo)",
  injection: "Inyección (guardarraíl)",
};

const pct = (value: number) => `${Math.round(value * 100)} %`;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");

/** Informe legible de una ejecución de evals. */
export function renderMarkdownReport(
  meta: ReportMeta,
  summary: EvalSummary,
  results: CaseResult[],
): string {
  const verdict = summary.passRate >= meta.threshold ? "✅ supera" : "❌ no supera";
  const failures = results.filter((r) => !r.pass);

  return [
    `# Evals de Melé · ${meta.runAt.toISOString().slice(0, 10)}`,
    "",
    `**Acierto global: ${summary.passed}/${summary.total} (${pct(summary.passRate)})** · ${verdict} el umbral del ${pct(meta.threshold)}`,
    "",
    "| Configuración | Valor |",
    "| --- | --- |",
    `| Modelo de chat | \`${meta.chatModel}\` |`,
    `| Modelo de embeddings | \`${meta.embeddingModel}\` |`,
    ...Object.entries(meta.promptVersions).map(
      ([name, version]) => `| Prompt ${name} | ${version} |`,
    ),
    `| Fecha simulada | ${meta.simulatedNow.toISOString()} |`,
    "",
    "## Por categoría",
    "",
    "| Categoría | Aciertos |",
    "| --- | --- |",
    ...Object.entries(summary.byCategory)
      .filter(([, value]) => value.total > 0)
      .map(
        ([category, value]) =>
          `| ${CATEGORY_NAMES[category] ?? category} | ${value.passed}/${value.total} |`,
      ),
    "",
    "## Latencia (casos que llaman al modelo)",
    "",
    `p50 ${seconds(summary.latencyMs.p50)} · p95 ${seconds(summary.latencyMs.p95)} · máxima ${seconds(summary.latencyMs.max)}`,
    "",
    "## Fallos",
    "",
    ...(failures.length === 0
      ? ["Ninguno."]
      : failures.flatMap((r) => [
          `- **${r.id}** · ${r.question}`,
          ...r.checks.filter((c) => !c.pass).map((c) => `  - ${c.name}: ${c.detail}`),
          ...(r.answer ? [`  - respuesta: «${r.answer}»`] : []),
        ])),
    "",
    "## Detalle",
    "",
    "| Caso | Categoría | Resultado | Tiempo |",
    "| --- | --- | --- | --- |",
    ...results.map(
      (r) =>
        `| ${cell(r.id)} | ${r.category} | ${r.pass ? "✅" : "❌"} | ${seconds(r.durationMs)} |`,
    ),
    "",
  ].join("\n");
}
