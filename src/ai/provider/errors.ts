import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  AuthenticationError,
  PermissionDeniedError,
  RateLimitError,
} from "openai";

export type AiErrorKind =
  "unavailable" | "timeout" | "auth" | "rate_limited" | "bad_response" | "not_indexed";

const MESSAGES: Record<AiErrorKind, string> = {
  unavailable: "El modelo no está disponible. Comprueba que Ollama está arrancado.",
  timeout: "El modelo ha tardado demasiado en responder. Inténtalo de nuevo.",
  auth: "El proveedor de modelos ha rechazado la clave configurada.",
  rate_limited: "El proveedor de modelos está saturado. Espera un momento y reinténtalo.",
  bad_response: "El modelo ha devuelto una respuesta que no se puede usar.",
  not_indexed: "Falta indexar la base de conocimiento: ejecuta pnpm rag:index.",
};

/** Error de modelos con un `kind` estable y un mensaje apto para mostrar. */
export class AiError extends Error {
  constructor(
    readonly kind: AiErrorKind,
    options?: { cause?: unknown },
  ) {
    super(MESSAGES[kind], options);
    this.name = "AiError";
  }
}

/** Traduce cualquier error del SDK o de red a un `AiError`. */
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof APIConnectionTimeoutError) return new AiError("timeout", { cause: error });
  if (error instanceof APIConnectionError) return new AiError("unavailable", { cause: error });
  if (error instanceof AuthenticationError || error instanceof PermissionDeniedError) {
    return new AiError("auth", { cause: error });
  }
  if (error instanceof RateLimitError) return new AiError("rate_limited", { cause: error });
  if (error instanceof APIError && (error.status ?? 500) >= 500) {
    return new AiError("unavailable", { cause: error });
  }
  return new AiError("bad_response", { cause: error });
}
