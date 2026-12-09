import type { ChatApiResponse, ChatTurn, Source } from "@/lib/chat-contract";
import { MODEL_OUTPUT_JSON_SCHEMA, parseModelOutput } from "./model-output";
import { buildSystemPrompt } from "./prompts/system-prompt";
import { AiError } from "./provider/errors";
import type { ChatMessage, ModelClient } from "./provider/types";
import type { Retrieve, SearchResult } from "./rag";

export interface AnswerDependencies {
  client: ModelClient;
  /** Recupera los fragmentos de `knowledge/` más parecidos a la pregunta. */
  retrieve: Retrieve;
  /** Reloj inyectable: el prompt incluye la fecha y los tests la fijan. */
  now: () => Date;
}

export interface Question {
  message: string;
  history: ChatTurn[];
}

/**
 * Orquesta la respuesta a una pregunta del visitante. Es independiente de
 * HTTP: el route handler y los scripts de evals la llaman igual.
 *
 * 1. Recupera fragmentos (RAG).
 * 2. Llama al modelo con los fragmentos delimitados y salida estructurada.
 * 3. Valida la salida y solo conserva fuentes que se recuperaron de verdad.
 */
export async function answerQuestion(
  question: Question,
  deps: AnswerDependencies,
): Promise<ChatApiResponse> {
  const retrieved = await deps.retrieve(question.message);

  const messages: ChatMessage[] = [
    { role: "system", content: buildSystemPrompt({ now: deps.now() }) },
    ...question.history,
    { role: "user", content: buildUserMessage(question.message, retrieved) },
  ];

  const result = await deps.client.chat({
    messages,
    jsonSchema: MODEL_OUTPUT_JSON_SCHEMA,
    temperature: 0.1,
  });
  const output = parseModelOutput(result.content);
  if (!output) throw new AiError("bad_response");

  const sources = citedSources(output.sources, retrieved);
  return {
    answer: output.answer,
    sources,
    toolUses: [],
    confidence: sources.length === 0 ? "baja" : output.confidence,
  };
}

/**
 * Mensaje del visitante con los fragmentos recuperados entre etiquetas. Las
 * etiquetas separan datos de instrucciones (prompt injection, OWASP LLM01).
 */
export function buildUserMessage(question: string, retrieved: SearchResult[]): string {
  const documents = retrieved
    .map(
      ({ chunk }) =>
        `<documento id="${chunk.slug}" titulo="${chunk.title}">\n${neutralizeTags(chunk.text)}\n</documento>`,
    )
    .join("\n");
  return `<documentos>\n${documents}\n</documentos>\n\nPregunta: ${neutralizeTags(question)}`;
}

/** Fuentes citadas por el modelo que están entre las recuperadas, sin repetir. */
export function citedSources(cited: string[], retrieved: SearchResult[]): Source[] {
  const titles = new Map(retrieved.map(({ chunk }) => [chunk.slug, chunk.title]));
  return [...new Set(cited)]
    .filter((slug) => titles.has(slug))
    .map((slug) => ({ slug, title: titles.get(slug)! }));
}

/** Impide que un texto abra o cierre las etiquetas de datos del prompt. */
function neutralizeTags(text: string): string {
  return text.replace(/<\/?\s*documentos?\b[^>]*>/gi, "");
}
