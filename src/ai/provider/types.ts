/**
 * Contrato propio con los modelos. El resto de la app depende de estos tipos,
 * nunca del SDK, para poder cambiar de proveedor o usar un cliente falso.
 */

export type ChatRole = "system" | "user" | "assistant" | "tool";

export interface ToolCall {
  id: string;
  name: string;
  /** Argumentos tal como los genera el modelo: JSON en texto, sin validar. */
  arguments: string;
}

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; toolCalls?: ToolCall[] }
  | { role: "tool"; toolCallId: string; content: string };

/** Herramienta que el modelo puede pedir ejecutar (function calling). */
export interface ToolDefinition {
  name: string;
  description: string;
  /** JSON Schema de los parámetros. */
  parameters: Record<string, unknown>;
}

export interface ChatRequest {
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  /** Fuerza una salida JSON que cumpla este JSON Schema (structured output). */
  jsonSchema?: { name: string; schema: Record<string, unknown> };
  temperature?: number;
  /** Tope de tokens generados; abarata llamadas de decisión. */
  maxTokens?: number;
}

export interface ChatResult {
  content: string | null;
  toolCalls: ToolCall[];
}

export interface ModelClient {
  chat(request: ChatRequest): Promise<ChatResult>;
  /** Un vector por texto, en el mismo orden. */
  embed(texts: string[]): Promise<number[][]>;
}
