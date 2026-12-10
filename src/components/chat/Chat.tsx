"use client";

import { useEffect, useReducer, useRef } from "react";
import type { ChatTurn } from "@/lib/chat-contract";
import { postChat, type SendChat } from "./chat-client";
import { chatReducer, initialChatState, recentHistory } from "./chat-state";
import { Composer } from "./Composer";
import { MessageList } from "./MessageList";
import { Suggestions } from "./Suggestions";
import styles from "./Chat.module.css";

interface ChatProps {
  /** Envío de la pregunta; por defecto, `POST /api/chat`. Los tests lo sustituyen. */
  send?: SendChat;
}

/** Pantalla de chat de Melé. */
export function Chat({ send = postChat }: ChatProps) {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [state.messages.length, state.status]);

  const ask = async (question: string, history: ChatTurn[]) => {
    try {
      const response = await send({ message: question, history });
      dispatch({ type: "answered", response });
    } catch (error) {
      dispatch({ type: "failed", error: error instanceof Error ? error.message : String(error) });
    }
  };

  const onSend = (question: string) => {
    const history = recentHistory(state.messages);
    dispatch({ type: "sent", question });
    void ask(question, history);
  };

  // Tras un error, el último mensaje es la pregunta fallida: el historial es lo anterior.
  const onRetry = () => {
    if (!state.lastQuestion) return;
    dispatch({ type: "retried" });
    void ask(state.lastQuestion, recentHistory(state.messages.slice(0, -1)));
  };

  const isEmpty = state.messages.length === 0;

  return (
    <div className={styles.chat}>
      <div className={styles.scroll} aria-live="polite">
        {isEmpty ? <Suggestions onPick={onSend} /> : <MessageList messages={state.messages} />}
        {state.status === "sending" && <p className={styles.thinking}>Melé está pensando…</p>}
        {state.status === "error" && (
          <div className={styles.error} role="alert">
            <p>{state.error}</p>
            <button type="button" className={styles.retry} onClick={onRetry}>
              Reintentar
            </button>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <Composer disabled={state.status === "sending"} onSend={onSend} />
    </div>
  );
}
