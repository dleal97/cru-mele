import type { ChatApiResponse, ChatTurn } from "@/lib/chat-contract";
import { AiError } from "./provider/errors";
import type { ChatMessage, ModelClient } from "./provider/types";
import { buildSystemPrompt } from "./prompts/system-prompt";

export interface AnswerDependencies {
  client: ModelClient;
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
 */
export async function answerQuestion(
  question: Question,
  deps: AnswerDependencies,
): Promise<ChatApiResponse> {
  const messages: ChatMessage[] = [
    { role: "system", content: buildSystemPrompt({ now: deps.now() }) },
    ...question.history,
    { role: "user", content: question.message },
  ];

  const result = await deps.client.chat({ messages, temperature: 0.2 });
  const answer = result.content?.trim();
  if (!answer) throw new AiError("bad_response");

  return { answer, sources: [], toolUses: [], confidence: "media" };
}
