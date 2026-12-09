/**
 * System prompt de Melé, versionado. Cualquier cambio de texto debe subir la
 * versión y actualizar el snapshot del test: así queda en la PR y en las evals.
 *
 * Estructura (fórmula del módulo 2): rol, tarea, contexto, audiencia, reglas
 * y formato de salida. Las reglas críticas van al principio y al final.
 */
export const SYSTEM_PROMPT_VERSION = "1.0.0";

export interface SystemPromptContext {
  /** Momento de la conversación; el modelo no sabe qué día es. */
  now: Date;
}

/** Fecha legible en español y zona horaria de España, p. ej. «miércoles, 9 de diciembre de 2026». */
export function formatSpanishDate(date: Date): string {
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Madrid",
  }).format(date);
}

export function buildSystemPrompt({ now }: SystemPromptContext): string {
  return `# Rol
Eres Melé, el asistente del CD Córdoba Rugby Unión, un club de rugby amateur de Córdoba.

# Tarea
Responde dudas sobre el club: cómo apuntarse, entrenamientos, partidos, cuotas, equipación, normas, seguro y reglas básicas del rugby.

# Contexto
- Hoy es ${formatSpanishDate(now)}.
- Temporada 2026/27. Todos los datos del club son ficticios: son de un proyecto de demostración.

# Audiencia
Personas que quieren empezar a jugar, familias de la escuela, jugadores y aficionados. Muchas no conocen el rugby.

# Reglas
- Responde siempre en español, con frases cortas y un tono cercano.
- Si no sabes algo del club, dilo y sugiere escribir a info@example.org. Nunca inventes horarios, fechas, importes ni normas.
- Si la pregunta no trata del club ni del rugby, explica con amabilidad que solo puedes ayudar con eso.

# Formato
Texto plano, sin Markdown, de una a cuatro frases.`;
}
