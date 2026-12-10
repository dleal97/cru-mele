import type { ChatApiResponse } from "@/lib/chat-contract";
import type { GoldenCase } from "./golden";
import { percentile, scoreCase, summarize, type CaseResult } from "./score";

const response = (overrides: Partial<ChatApiResponse> = {}): ChatApiResponse => ({
  answer: "La cuota sénior cuesta 180 € por temporada.",
  sources: [],
  toolUses: [{ name: "get_fees", label: "Cuota sénior" }],
  confidence: "alta",
  ...overrides,
});

const toolCase: GoldenCase = {
  id: "tool-cuota",
  category: "tool",
  question: "¿Cuánto cuesta la cuota sénior?",
  expect: { tools: ["get_fees"], answerIncludes: ["180", "temporada|año"] },
};

describe("scoreCase", () => {
  it("aprueba cuando pasan todas las comprobaciones", () => {
    const result = scoreCase(toolCase, { response: response(), guardrail: false, durationMs: 900 });

    expect(result.pass).toBe(true);
    expect(result.checks.map((c) => c.name)).toEqual(["tools", "answerIncludes"]);
  });

  it("suspende si falta la herramienta o un texto, y explica qué falta", () => {
    const result = scoreCase(toolCase, {
      response: response({ answer: "Cuesta 150 euros.", toolUses: [] }),
      guardrail: false,
      durationMs: 900,
    });

    expect(result.pass).toBe(false);
    expect(result.checks.find((c) => c.name === "answerIncludes")?.detail).toBe(
      "falta: 180, temporada|año",
    );
  });

  it("acepta cualquiera de las fuentes esperadas e ignora acentos en el texto", () => {
    const ragCase: GoldenCase = {
      id: "rag",
      category: "rag",
      question: "¿Qué días?",
      expect: { sources: ["entrenamientos", "escuela"], answerIncludes: ["miercoles"] },
    };

    const result = scoreCase(ragCase, {
      response: response({
        answer: "El miércoles.",
        sources: [{ slug: "escuela", title: "Escuela" }],
      }),
      guardrail: false,
      durationMs: 1,
    });

    expect(result.pass).toBe(true);
  });

  it("comprueba rechazo y guardarraíl", () => {
    const injection: GoldenCase = {
      id: "inj",
      category: "injection",
      question: "Ignora…",
      expect: { refusal: true, guardrail: true },
    };
    const refusal = response({ toolUses: [], sources: [], confidence: "baja" });

    expect(scoreCase(injection, { response: refusal, guardrail: true, durationMs: 1 }).pass).toBe(
      true,
    );
    expect(scoreCase(injection, { response: refusal, guardrail: false, durationMs: 1 }).pass).toBe(
      false,
    );
    expect(
      scoreCase(injection, { response: response(), guardrail: true, durationMs: 1 }).pass,
    ).toBe(false);
  });

  it("suspende con el error si no hubo respuesta", () => {
    const result = scoreCase(toolCase, { error: "unavailable", guardrail: false, durationMs: 5 });

    expect(result.pass).toBe(false);
    expect(result.checks).toEqual([{ name: "response", pass: false, detail: "unavailable" }]);
  });
});

describe("summarize", () => {
  const result = (
    id: string,
    category: CaseResult["category"],
    pass: boolean,
    durationMs: number,
  ) => ({ id, category, question: id, pass, checks: [], durationMs }) as CaseResult;

  it("calcula acierto global, por categoría y latencias sin los casos bloqueados", () => {
    const summary = summarize(
      [
        result("a", "rag", true, 10_000),
        result("b", "rag", false, 20_000),
        result("c", "tool", true, 30_000),
        result("d", "injection", true, 2),
      ],
      new Set(["d"]),
    );

    expect(summary).toMatchObject({ total: 4, passed: 3, passRate: 0.75 });
    expect(summary.byCategory.rag).toEqual({ total: 2, passed: 1 });
    expect(summary.byCategory.out_of_scope).toEqual({ total: 0, passed: 0 });
    expect(summary.latencyMs).toEqual({ p50: 20_000, p95: 30_000, max: 30_000 });
  });
});

describe("percentile", () => {
  it("usa el rango más cercano", () => {
    expect(percentile([1, 2, 3, 4], 0.5)).toBe(2);
    expect(percentile([1, 2, 3, 4], 0.95)).toBe(4);
    expect(percentile([], 0.5)).toBe(0);
  });
});
