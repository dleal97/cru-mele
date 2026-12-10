import { formatSpanishDate } from "./system-prompt";

/**
 * Prompt de la primera llamada: solo decide si hacen falta datos del club.
 * Es corto a propósito (sin documentos) para que la decisión sea rápida.
 * Cualquier cambio de texto debe subir la versión y el snapshot.
 */
export const TOOLS_PROMPT_VERSION = "1.0.0";

export function buildToolsPrompt({ now }: { now: Date }): string {
  return `Eres el enrutador de Melé, el asistente del CD Córdoba Rugby Unión. Hoy es ${formatSpanishDate(now)}.
Decide si para responder hacen falta datos exactos del club:
- Fecha, hora o rival de un partido: get_next_match.
- Días u horas de entrenamiento: get_training_schedule.
- Precio o importe de una cuota: get_fees.
Si la pregunta pide alguno de esos datos, llama a la herramienta con el equipo o la categoría que corresponda. Si no, no llames a ninguna y responde solo «sin datos».`;
}
