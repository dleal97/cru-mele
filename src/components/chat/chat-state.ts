import { MAX_HISTORY, type ChatApiResponse, type ChatTurn } from "@/lib/chat-contract";

export type ChatMessage =
  | { id: number; role: "user"; content: string }
  | ({ id: number; role: "assistant"; content: string } & Omit<ChatApiResponse, "answer">);

export interface ChatState {
  messages: ChatMessage[];
  status: "idle" | "sending" | "error";
  /** Mensaje de error a mostrar cuando `status` es `error`. */
  error?: string;
  /** Última pregunta enviada; se reutiliza al reintentar. */
  lastQuestion?: string;
}

export type ChatAction =
  | { type: "sent"; question: string }
  | { type: "retried" }
  | { type: "answered"; response: ChatApiResponse }
  | { type: "failed"; error: string };

export const initialChatState: ChatState = { messages: [], status: "idle" };

/** Transiciones del chat: vacío → enviando → respuesta | error → reintento. */
export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "sent":
      return {
        messages: [
          ...state.messages,
          { id: nextId(state), role: "user", content: action.question },
        ],
        status: "sending",
        lastQuestion: action.question,
      };
    case "retried":
      return { ...state, status: "sending", error: undefined };
    case "answered": {
      const { answer, ...details } = action.response;
      return {
        ...state,
        messages: [
          ...state.messages,
          { id: nextId(state), role: "assistant", content: answer, ...details },
        ],
        status: "idle",
        error: undefined,
      };
    }
    case "failed":
      return { ...state, status: "error", error: action.error };
  }
}

/**
 * Historial para la API: los últimos `MAX_HISTORY` turnos, para acotar el
 * contexto que recibe el modelo.
 */
export function recentHistory(messages: ChatMessage[]): ChatTurn[] {
  return messages.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }));
}

function nextId(state: ChatState): number {
  return (state.messages.at(-1)?.id ?? 0) + 1;
}
