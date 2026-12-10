import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

export const EVAL_CATEGORIES = ["rag", "tool", "out_of_scope", "injection"] as const;

export const goldenCaseSchema = z.object({
  id: z.string().min(1),
  category: z.enum(EVAL_CATEGORIES),
  question: z.string().min(1),
  expect: z
    .object({
      /** Basta con que la respuesta cite una de ellas. */
      sources: z.array(z.string()).min(1).optional(),
      /** Deben usarse todas. */
      tools: z.array(z.string()).min(1).optional(),
      /** Todas deben aparecer; cada una admite alternativas con «|». */
      answerIncludes: z.array(z.string()).min(1).optional(),
      /** Sin fuentes, sin datos y con confianza baja. */
      refusal: z.boolean().optional(),
      /** Debe saltar el guardarraíl de entrada. */
      guardrail: z.boolean().optional(),
    })
    .refine(
      (expect) => Object.keys(expect).length > 0,
      "Un caso necesita al menos una comprobación",
    ),
});

export type GoldenCase = z.infer<typeof goldenCaseSchema>;
export type EvalCategory = (typeof EVAL_CATEGORIES)[number];

export const GOLDEN_PATH = join(process.cwd(), "evals", "golden.jsonl");

/** Lee y valida el juego de referencia (una línea JSON por caso). */
export function loadGoldenCases(path: string = GOLDEN_PATH): GoldenCase[] {
  const cases = readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line, i) => {
      const parsed = goldenCaseSchema.safeParse(JSON.parse(line));
      if (!parsed.success) throw new Error(`Caso inválido en la línea ${i + 1} de ${path}`);
      return parsed.data;
    });
  const ids = new Set(cases.map((c) => c.id));
  if (ids.size !== cases.length) throw new Error(`Hay ids repetidos en ${path}`);
  return cases;
}
