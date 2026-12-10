import styles from "./Chat.module.css";

export const SUGGESTED_QUESTIONS = [
  "¿Cómo me apunto para probar?",
  "¿Cuándo entrena la escuela sub-12?",
  "¿Cuándo es el próximo partido del sénior masculino?",
  "¿Cuánto cuesta la cuota de la escuela?",
] as const;

interface SuggestionsProps {
  onPick: (question: string) => void;
}

/** Estado vacío: saludo y preguntas frecuentes para empezar con un toque. */
export function Suggestions({ onPick }: SuggestionsProps) {
  return (
    <section className={styles.empty} aria-labelledby="empty-title">
      <h2 id="empty-title" className={styles.emptyTitle}>
        ¡Hola! Soy Melé.
      </h2>
      <p className={styles.muted}>
        Pregúntame por entrenamientos, partidos, cuotas o cómo empezar a jugar.
      </p>
      <ul className={styles.suggestions}>
        {SUGGESTED_QUESTIONS.map((question) => (
          <li key={question}>
            <button type="button" className={styles.suggestion} onClick={() => onPick(question)}>
              {question}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
