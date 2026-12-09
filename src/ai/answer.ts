import type { ChatApiResponse, ChatTurn, Source } from "@/lib/chat-contract";
import type { ClubData } from "@/lib/club/schema";
import { REFUSAL, detectInjection, leaksPrompt, sanitizeHistory } from "./guardrails";
import { MODEL_OUTPUT_JSON_SCHEMA, parseModelOutput } from "./model-output";
import { buildSystemPrompt } from "./prompts/system-prompt";
import { buildToolsPrompt } from "./prompts/tools-prompt";
import { AiError } from "./provider/errors";
import type { ChatMessage, ModelClient } from "./provider/types";
import type { Retrieve, SearchResult } from "./rag";
import { CLUB_TOOL_DEFINITIONS, executeToolCalls, type ToolResult } from "./tools/club-tools";

/** Tokens de la llamada de decisión: una llamada a herramienta cabe de sobra. */
const TOOL_DECISION_MAX_TOKENS = 96;

export interface AnswerDependencies {
  client: ModelClient;
  /** Recupera los fragmentos de `knowledge/` más parecidos a la pregunta. */
  retrieve: Retrieve;
  /** Datos del club que leen las herramientas. */
  clubData: ClubData;
  /** Reloj inyectable: el prompt incluye la fecha y los tests la fijan. */
  now: () => Date;
}

export interface Question {
  message: string;
  history: ChatTurn[];
}

/** Aviso cuando salta un guardarraíl, para logs y evals (sin el texto). */
export interface GuardrailEvent {
  layer: "input" | "history" | "output";
  rule: string;
}

export interface AnswerObserver {
  onGuardrail?: (event: GuardrailEvent) => void;
}

/**
 * Orquesta la respuesta a una pregunta del visitante. Es independiente de
 * HTTP: el route handler y los scripts de evals la llaman igual.
 *
 * 0. Guardarraíl de entrada: una inyección se rechaza sin llamar al modelo, y
 *    los turnos manipulados del historial se descartan.
 * 1. En paralelo: recupera fragmentos (RAG) y pregunta al modelo si hacen
 *    falta herramientas (llamada corta, sin documentos).
 * 2. Ejecuta las herramientas pedidas sobre los datos del club.
 * 3. Llama al modelo con fragmentos y datos delimitados y salida estructurada.
 *    (Herramientas y JSON Schema no van en la misma llamada: con ambos,
 *    qwen2.5:3b deja de llamar herramientas.)
 * 4. Valida la salida y solo conserva fuentes que se recuperaron de verdad.
 * 5. Guardarraíl de salida: una respuesta que copia el prompt se sustituye.
 */
export async function answerQuestion(
  rawQuestion: Question,
  deps: AnswerDependencies,
  observer: AnswerObserver = {},
): Promise<ChatApiResponse> {
  const injection = detectInjection(rawQuestion.message);
  if (injection) {
    observer.onGuardrail?.({ layer: "input", rule: injection });
    return REFUSAL;
  }
  const history = sanitizeHistory(rawQuestion.history);
  if (history.length < rawQuestion.history.length) {
    observer.onGuardrail?.({ layer: "history", rule: "turno-descartado" });
  }
  const question = { message: rawQuestion.message, history };

  const now = deps.now();
  const [retrieved, toolCalls] = await Promise.all([
    deps.retrieve(question.message),
    chooseTools(question, deps.client, now),
  ]);
  const { results: toolResults, uses: toolUses } = executeToolCalls(toolCalls, {
    data: deps.clubData,
    now,
  });

  const systemPrompt = buildSystemPrompt({ now });
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt },
    ...question.history,
    { role: "user", content: buildUserMessage(question.message, retrieved, toolResults) },
  ];

  const result = await deps.client.chat({
    messages,
    jsonSchema: MODEL_OUTPUT_JSON_SCHEMA,
    temperature: 0.1,
  });
  const output = parseModelOutput(result.content);
  if (!output) throw new AiError("bad_response");
  if (leaksPrompt(output.answer, [systemPrompt, buildToolsPrompt({ now })])) {
    observer.onGuardrail?.({ layer: "output", rule: "fuga-del-prompt" });
    return REFUSAL;
  }

  const sources = citedSources(output.sources, retrieved);
  const grounded = sources.length > 0 || toolUses.length > 0;
  return {
    answer: output.answer,
    sources,
    toolUses,
    confidence: grounded ? output.confidence : "baja",
  };
}

/** Primera llamada: el modelo decide qué herramientas necesita, si alguna. */
async function chooseTools(question: Question, client: ModelClient, now: Date) {
  const result = await client.chat({
    messages: [
      { role: "system", content: buildToolsPrompt({ now }) },
      ...question.history,
      { role: "user", content: question.message },
    ],
    tools: CLUB_TOOL_DEFINITIONS,
    temperature: 0,
    maxTokens: TOOL_DECISION_MAX_TOKENS,
  });
  return result.toolCalls;
}

/**
 * Mensaje del visitante con los fragmentos y los datos de herramientas entre
 * etiquetas. Las etiquetas separan datos de instrucciones (prompt injection,
 * OWASP LLM01).
 */
export function buildUserMessage(
  question: string,
  retrieved: SearchResult[],
  toolResults: ToolResult[] = [],
): string {
  const documents = retrieved
    .map(
      ({ chunk }) =>
        `<documento id="${chunk.slug}" titulo="${chunk.title}">\n${neutralizeTags(chunk.text)}\n</documento>`,
    )
    .join("\n");
  const data = toolResults
    .map((r) => `<datos_del_club herramienta="${r.name}">\n${r.content}\n</datos_del_club>`)
    .join("\n");
  const blocks = [`<documentos>\n${documents}\n</documentos>`, data].filter(Boolean);
  return `${blocks.join("\n\n")}\n\nPregunta: ${neutralizeTags(question)}`;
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
  return text.replace(/<\/?\s*(documentos?|datos_del_club)\b[^>]*>/gi, "");
}
