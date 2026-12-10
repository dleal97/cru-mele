import { z } from "zod";

/**
 * Contrato de `POST /api/chat`, compartido por la UI y el route handler.
 * Todo lo que cruza la red se valida contra estos schemas en ambos lados.
 */

export const MAX_MESSAGE_CHARS = 500;
export const MAX_HISTORY = 10;

export const chatTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

export const chatApiRequestSchema = z.object({
  message: z.string().trim().min(1, "El mensaje está vacío").max(MAX_MESSAGE_CHARS),
  history: z.array(chatTurnSchema).max(MAX_HISTORY).default([]),
});

/** Documento de `knowledge/` que respalda la respuesta. */
export const sourceSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
});

/** Herramienta que se ejecutó para obtener datos del club. */
export const toolUseSchema = z.object({
  name: z.string().min(1),
  /** Frase corta para la UI, p. ej. «Próximo partido del sénior masculino». */
  label: z.string().min(1),
});

export const chatApiResponseSchema = z.object({
  answer: z.string().min(1),
  sources: z.array(sourceSchema),
  toolUses: z.array(toolUseSchema),
  confidence: z.enum(["alta", "media", "baja"]),
});

export const chatApiErrorSchema = z.object({
  error: z.object({
    kind: z.string(),
    message: z.string(),
  }),
});

export type ChatTurn = z.infer<typeof chatTurnSchema>;
export type ChatApiRequest = z.input<typeof chatApiRequestSchema>;
export type ChatApiResponse = z.infer<typeof chatApiResponseSchema>;
export type ChatApiError = z.infer<typeof chatApiErrorSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type ToolUse = z.infer<typeof toolUseSchema>;
