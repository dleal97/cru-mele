import type { ChatMessage } from "./chat-state";
import styles from "./Chat.module.css";

interface MessageListProps {
  messages: ChatMessage[];
}

/** Conversación: burbujas del visitante y de Melé con sus fuentes y datos. */
export function MessageList({ messages }: MessageListProps) {
  return (
    <ol className={styles.messages}>
      {messages.map((message) =>
        message.role === "user" ? (
          <li key={message.id} className={`${styles.bubble} ${styles.user}`}>
            <span className={styles.srOnly}>Tú: </span>
            {message.content}
          </li>
        ) : (
          <li key={message.id} className={`${styles.bubble} ${styles.assistant}`}>
            <span className={styles.srOnly}>Melé: </span>
            <p className={styles.answer}>{message.content}</p>
            {message.sources.length > 0 && (
              <div className={styles.meta}>
                <span className={styles.metaLabel}>Fuentes</span>
                <ul aria-label="Fuentes">
                  {message.sources.map((source) => (
                    <li key={source.slug}>{source.title}</li>
                  ))}
                </ul>
              </div>
            )}
            {message.toolUses.length > 0 && (
              <div className={styles.meta}>
                <span className={styles.metaLabel}>Datos consultados</span>
                <ul aria-label="Datos consultados">
                  {message.toolUses.map((tool) => (
                    <li key={tool.label}>{tool.label}</li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ),
      )}
    </ol>
  );
}
