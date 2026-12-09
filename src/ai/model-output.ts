import { z } from "zod";

/**
 * Lo que el modelo debe devolver (structured output). Se pide con JSON Schema
 * y se vuelve a validar con zod: el servidor nunca se fía del modelo.
 */
export const modelOutputSchema = z.object({
  answer: z.string().trim().min(1),
  /** Ids de los documentos usados (los `id` de `<documento>`). */
  sources: z.array(z.string()),
  confidence: z.enum(["alta", "media", "baja"]),
});

export type ModelOutput = z.infer<typeof modelOutputSchema>;

/** JSON Schema de la salida para `response_format`. */
export const MODEL_OUTPUT_JSON_SCHEMA = {
  name: "respuesta_mele",
  schema: z.toJSONSchema(modelOutputSchema, { target: "draft-7" }) as Record<string, unknown>,
};

/** Valida la salida del modelo; `undefined` si no es JSON o no cumple el schema. */
export function parseModelOutput(content: string | null): ModelOutput | undefined {
  if (!content) return undefined;
  try {
    const parsed = modelOutputSchema.safeParse(JSON.parse(content));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
