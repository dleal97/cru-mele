import { AiError } from "../provider/errors";
import type { ChatRequest, ChatResult, ModelClient } from "../provider/types";

/** Dimensión de los embeddings falsos. */
export const FAKE_EMBEDDING_DIMENSIONS = 64;

export type FakeReply = ChatResult | AiError | ((request: ChatRequest) => ChatResult);

export interface FakeModelClient extends ModelClient {
  /** Peticiones de chat recibidas, en orden. */
  readonly chatRequests: ChatRequest[];
  /** Textos recibidos en cada llamada a `embed`. */
  readonly embedCalls: string[][];
}

/**
 * Cliente de modelos para tests: devuelve respuestas guionizadas en orden y
 * embeddings deterministas (bolsa de palabras), sin red.
 * Si se acaban las respuestas, falla para que el test lo note.
 */
export function createFakeModelClient(replies: FakeReply[] = []): FakeModelClient {
  const queue = [...replies];
  const chatRequests: ChatRequest[] = [];
  const embedCalls: string[][] = [];

  return {
    chatRequests,
    embedCalls,
    async chat(request) {
      chatRequests.push(structuredClone(request));
      const reply = queue.shift();
      if (!reply) throw new Error("FakeModelClient: no quedan respuestas guionizadas");
      if (reply instanceof AiError) throw reply;
      return typeof reply === "function" ? reply(request) : reply;
    },
    async embed(texts) {
      embedCalls.push([...texts]);
      return texts.map(fakeEmbedding);
    },
  };
}

/** Respuesta de texto del modelo, sin herramientas. */
export const textReply = (content: string): ChatResult => ({ content, toolCalls: [] });

/** Respuesta del modelo que pide ejecutar una herramienta. */
export const toolCallReply = (
  name: string,
  args: Record<string, unknown>,
  id = `call-${name}`,
): ChatResult => ({
  content: null,
  toolCalls: [{ id, name, arguments: JSON.stringify(args) }],
});

/**
 * Embedding determinista: cada palabra (en minúsculas, sin acentos) suma 1 en
 * una posición derivada de su hash. Textos con palabras comunes quedan cerca.
 */
export function fakeEmbedding(text: string): number[] {
  const vector = new Array<number>(FAKE_EMBEDDING_DIMENSIONS).fill(0);
  const words = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .match(/[a-z0-9]{3,}/g);
  for (const word of words ?? []) {
    let hash = 0;
    for (const char of word) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    vector[hash % FAKE_EMBEDDING_DIMENSIONS]! += 1;
  }
  return vector;
}
