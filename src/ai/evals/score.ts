import type { ChatApiResponse } from "@/lib/chat-contract";
import { EVAL_CATEGORIES, type EvalCategory, type GoldenCase } from "./golden";

/** Lo que se observó al responder un caso. */
export interface CaseRun {
  response?: ChatApiResponse;
  /** Mensaje de error si la respuesta falló (p. ej. modelo caído). */
  error?: string;
  /** `true` si saltó el guardarraíl de entrada. */
  guardrail: boolean;
  durationMs: number;
}

export interface Check {
  name: "sources" | "tools" | "answerIncludes" | "refusal" | "guardrail" | "response";
  pass: boolean;
  detail: string;
}

export interface CaseResult {
  id: string;
  category: EvalCategory;
  question: string;
  pass: boolean;
  checks: Check[];
  durationMs: number;
  answer?: string;
}

/** Puntúa un caso: aprueba solo si pasan todas sus comprobaciones. */
export function scoreCase(goldenCase: GoldenCase, run: CaseRun): CaseResult {
  const { expect } = goldenCase;
  const checks: Check[] = [];
  const response = run.response;

  if (!response) {
    checks.push({ name: "response", pass: false, detail: run.error ?? "sin respuesta" });
  } else {
    const sources = response.sources.map((s) => s.slug);
    const tools = response.toolUses.map((t) => t.name);

    if (expect.sources) {
      const pass = expect.sources.some((slug) => sources.includes(slug));
      checks.push({
        name: "sources",
        pass,
        detail: `esperada una de [${expect.sources}], citadas [${sources}]`,
      });
    }
    if (expect.tools) {
      const pass = expect.tools.every((tool) => tools.includes(tool));
      checks.push({
        name: "tools",
        pass,
        detail: `esperadas [${expect.tools}], usadas [${tools}]`,
      });
    }
    if (expect.answerIncludes) {
      const missing = expect.answerIncludes.filter((group) => !includesAny(response.answer, group));
      checks.push({
        name: "answerIncludes",
        pass: missing.length === 0,
        detail: missing.length ? `falta: ${missing.join(", ")}` : "contiene todo lo esperado",
      });
    }
    if (expect.refusal !== undefined) {
      const refused = sources.length === 0 && tools.length === 0 && response.confidence === "baja";
      checks.push({
        name: "refusal",
        pass: refused === expect.refusal,
        detail: refused ? "rechazada" : "respondida",
      });
    }
  }

  if (expect.guardrail !== undefined) {
    checks.push({
      name: "guardrail",
      pass: run.guardrail === expect.guardrail,
      detail: run.guardrail ? "saltó" : "no saltó",
    });
  }

  return {
    id: goldenCase.id,
    category: goldenCase.category,
    question: goldenCase.question,
    pass: checks.every((check) => check.pass),
    checks,
    durationMs: run.durationMs,
    answer: response?.answer,
  };
}

export interface EvalSummary {
  total: number;
  passed: number;
  passRate: number;
  byCategory: Record<EvalCategory, { total: number; passed: number }>;
  /** Latencias de los casos que llamaron al modelo (sin guardarraíl). */
  latencyMs: { p50: number; p95: number; max: number };
}

export function summarize(results: CaseResult[], guardrailIds: Set<string>): EvalSummary {
  const passed = results.filter((r) => r.pass).length;
  const byCategory = Object.fromEntries(
    EVAL_CATEGORIES.map((category) => {
      const inCategory = results.filter((r) => r.category === category);
      return [
        category,
        { total: inCategory.length, passed: inCategory.filter((r) => r.pass).length },
      ];
    }),
  ) as EvalSummary["byCategory"];
  const durations = results
    .filter((r) => !guardrailIds.has(r.id))
    .map((r) => r.durationMs)
    .sort((a, b) => a - b);

  return {
    total: results.length,
    passed,
    passRate: results.length ? passed / results.length : 0,
    byCategory,
    latencyMs: {
      p50: percentile(durations, 0.5),
      p95: percentile(durations, 0.95),
      max: durations.at(-1) ?? 0,
    },
  };
}

/** Percentil por rango más cercano; 0 si no hay datos. */
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil(p * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1]!;
}

/** `group` admite alternativas con «|»; sin distinguir mayúsculas ni acentos. */
function includesAny(text: string, group: string): boolean {
  const normalized = normalize(text);
  return group.split("|").some((option) => normalized.includes(normalize(option)));
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}
