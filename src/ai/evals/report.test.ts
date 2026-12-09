import { renderMarkdownReport } from "./report";
import type { CaseResult, EvalSummary } from "./score";

const results: CaseResult[] = [
  { id: "ok", category: "rag", question: "¿A?", pass: true, checks: [], durationMs: 12_000 },
  {
    id: "mal",
    category: "tool",
    question: "¿Cuánto cuesta?",
    pass: false,
    checks: [{ name: "answerIncludes", pass: false, detail: "falta: 180" }],
    durationMs: 20_000,
    answer: "Cuesta 150 euros.",
  },
];

const summary: EvalSummary = {
  total: 2,
  passed: 1,
  passRate: 0.5,
  byCategory: {
    rag: { total: 1, passed: 1 },
    tool: { total: 1, passed: 0 },
    out_of_scope: { total: 0, passed: 0 },
    injection: { total: 0, passed: 0 },
  },
  latencyMs: { p50: 12_000, p95: 20_000, max: 20_000 },
};

describe("renderMarkdownReport", () => {
  const report = renderMarkdownReport(
    {
      runAt: new Date("2026-12-09T20:00:00Z"),
      simulatedNow: new Date("2026-12-09T11:00:00Z"),
      chatModel: "qwen2.5:3b",
      embeddingModel: "bge-m3",
      promptVersions: { sistema: "1.2.0", herramientas: "1.0.0" },
      threshold: 0.8,
    },
    summary,
    results,
  );

  it("muestra el acierto, el veredicto y la configuración", () => {
    expect(report).toContain("**Acierto global: 1/2 (50 %)** · ❌ no supera el umbral del 80 %");
    expect(report).toContain("| Modelo de chat | `qwen2.5:3b` |");
    expect(report).toContain("| Prompt sistema | 1.2.0 |");
  });

  it("lista solo las categorías con casos y la latencia", () => {
    expect(report).toContain("| Herramientas (dato exacto) | 0/1 |");
    expect(report).not.toContain("Fuera de ámbito");
    expect(report).toContain("p50 12.0 s · p95 20.0 s · máxima 20.0 s");
  });

  it("explica cada fallo con la respuesta obtenida", () => {
    expect(report).toContain("- **mal** · ¿Cuánto cuesta?");
    expect(report).toContain("  - answerIncludes: falta: 180");
    expect(report).toContain("  - respuesta: «Cuesta 150 euros.»");
  });
});
