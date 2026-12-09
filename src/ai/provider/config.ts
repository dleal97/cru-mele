import { z } from "zod";

/** Configuración de modelos. Por defecto, Ollama local sin clave. */
export interface AiConfig {
  baseUrl: string;
  apiKey: string;
  chatModel: string;
  embeddingModel: string;
  timeoutMs: number;
}

export const DEFAULT_AI_CONFIG: AiConfig = {
  baseUrl: "http://localhost:11434/v1",
  apiKey: "ollama",
  chatModel: "qwen2.5:3b",
  // Elegido midiendo la recuperación en español (evals/retrieval.jsonl).
  embeddingModel: "bge-m3",
  timeoutMs: 60_000,
};

/** Cadena vacía o solo espacios cuenta como «no definida». */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    schema.optional(),
  );

const envSchema = z.object({
  AI_BASE_URL: optional(z.url({ protocol: /^https?$/ })),
  AI_API_KEY: optional(z.string().trim()),
  AI_CHAT_MODEL: optional(z.string().trim()),
  AI_EMBEDDING_MODEL: optional(z.string().trim()),
  AI_TIMEOUT_MS: optional(z.coerce.number().int().positive()),
});

/** Lee la configuración de modelos del entorno; falla nombrando la variable. */
export function readAiConfig(env: Record<string, string | undefined> = process.env): AiConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const variable = parsed.error.issues[0]?.path.join(".");
    throw new Error(`Configuración de modelos inválida: revisa ${variable} en .env`);
  }
  const vars = parsed.data;
  return {
    baseUrl: vars.AI_BASE_URL ?? DEFAULT_AI_CONFIG.baseUrl,
    apiKey: vars.AI_API_KEY ?? DEFAULT_AI_CONFIG.apiKey,
    chatModel: vars.AI_CHAT_MODEL ?? DEFAULT_AI_CONFIG.chatModel,
    embeddingModel: vars.AI_EMBEDDING_MODEL ?? DEFAULT_AI_CONFIG.embeddingModel,
    timeoutMs: vars.AI_TIMEOUT_MS ?? DEFAULT_AI_CONFIG.timeoutMs,
  };
}

/** La configuración sin la clave, para logs y diagnósticos. */
export function describeAiConfig(config: AiConfig): Omit<AiConfig, "apiKey"> {
  return {
    baseUrl: config.baseUrl,
    chatModel: config.chatModel,
    embeddingModel: config.embeddingModel,
    timeoutMs: config.timeoutMs,
  };
}
