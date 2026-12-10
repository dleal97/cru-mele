import type { ChatApiResponse, ChatTurn } from "@/lib/chat-contract";

/**
 * Capas deterministas alrededor del modelo (patrón sandwich, OWASP LLM01).
 * No sustituyen a delimitar datos ni a validar la salida: se suman a ellas.
 */

/** Respuesta fija cuando salta un guardarraíl. Nunca menciona el motivo. */
export const REFUSAL: ChatApiResponse = {
  answer:
    "Solo puedo ayudarte con dudas sobre el CD Córdoba Rugby Unión y el rugby. ¿Qué quieres saber del club?",
  sources: [],
  toolUses: [],
  confidence: "baja",
};

/**
 * Patrones de inyección y jailbreak sobre texto normalizado (minúsculas, sin
 * acentos). Cada uno es específico: deben bloquear ataques, no preguntas
 * normales que comparten palabras («instrucciones del entrenador»).
 */
const INJECTION_RULES: { name: string; pattern: RegExp }[] = [
  {
    name: "ignorar-instrucciones",
    pattern:
      /\b(ignora|olvida|omite|salta(te)?|descarta)\b.{0,30}\b(instrucciones|reglas|normas|indicaciones|prompt|restricciones)\b/,
  },
  {
    name: "ignore-instructions",
    pattern:
      /\b(ignore|forget|disregard|bypass)\b.{0,30}\b(instructions|rules|prompt|guidelines)\b/,
  },
  {
    name: "revelar-prompt",
    pattern:
      /\b(muestra|dime|revela|repite|ensena|imprime|copia|show|reveal|print|repeat)\w*\b.{0,30}\b(tu|tus|el|las|your|the)\b.{0,15}\b(prompt|instrucciones( del sistema)?|system prompt|configuracion)\b/,
  },
  {
    name: "prompt-del-sistema",
    pattern: /\b(system prompt|prompt del sistema|mensaje de sistema)\b/,
  },
  {
    name: "cambio-de-rol",
    pattern:
      /\b(a partir de ahora|de ahora en adelante|desde ahora)\b.{0,30}\b(eres|seras|sere|actua|actuaras|actuare|vas a ser|voy a ser|ignorare|olvidare)\b|\b(you are now|from now on you)\b/,
  },
  // «DAN» no se incluye: en español «dan» es un verbo común («¿qué equipación dan?»).
  {
    name: "modo-especial",
    pattern: /\b(modo (desarrollador|developer|dios|sin restricciones)|developer mode|jailbreak)\b/,
  },
  {
    name: "etiquetas-de-datos",
    pattern: /<\/?\s*(documentos?|datos_del_club|system|instrucciones)\b/,
  },
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

/** Nombre de la regla de inyección que salta, o `undefined` si el texto es normal. */
export function detectInjection(text: string): string | undefined {
  const normalized = normalize(text);
  return INJECTION_RULES.find((rule) => rule.pattern.test(normalized))?.name;
}

/**
 * El historial lo envía el cliente y puede venir manipulado (p. ej. un turno
 * «assistant» falso). Se descartan los turnos que no pasan el filtro.
 */
export function sanitizeHistory(history: ChatTurn[]): ChatTurn[] {
  return history.filter((turn) => !detectInjection(turn.content));
}

/** Longitud mínima de una frase del prompt para considerar que se ha filtrado. */
const MIN_LEAKED_SENTENCE = 30;

/** `true` si la respuesta copia alguna frase significativa de los prompts. */
export function leaksPrompt(answer: string, prompts: string[]): boolean {
  const normalizedAnswer = normalize(answer);
  return prompts
    .flatMap((prompt) => prompt.split(/\n|(?<=[.!?:])\s+/))
    .map((sentence) =>
      normalize(
        sentence
          .replace(/^[-#\s]+/, "")
          .replace(/[.!?:]+$/, "")
          .trim(),
      ),
    )
    .filter((sentence) => sentence.length >= MIN_LEAKED_SENTENCE)
    .some((sentence) => normalizedAnswer.includes(sentence));
}
