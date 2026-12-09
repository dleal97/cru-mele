"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { MAX_MESSAGE_CHARS } from "@/lib/chat-contract";
import styles from "./Chat.module.css";

interface ComposerProps {
  disabled: boolean;
  onSend: (question: string) => void;
}

/** Campo de texto: Enter envía, Mayús+Enter salta de línea. */
export function Composer({ disabled, onSend }: ComposerProps) {
  const [text, setText] = useState("");
  const question = text.trim();
  const canSend = !disabled && question.length > 0;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSend) return;
    onSend(question);
    setText("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form className={styles.composer} onSubmit={submit}>
      <label htmlFor="chat-input" className={styles.srOnly}>
        Escribe tu pregunta
      </label>
      <textarea
        id="chat-input"
        className={styles.input}
        rows={1}
        maxLength={MAX_MESSAGE_CHARS}
        placeholder="Escribe tu pregunta…"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <button type="submit" className={styles.send} disabled={!canSend}>
        Enviar
      </button>
    </form>
  );
}
