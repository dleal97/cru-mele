import { answerQuestion, type AnswerDependencies, type GuardrailEvent } from "@/ai/answer";
import { AiError, type AiErrorKind } from "@/ai/provider";
import { chatApiRequestSchema, type ChatApiError } from "@/lib/chat-contract";

/** Línea de log estructurada. Nunca incluye el texto del visitante. */
export interface ChatLogEntry {
  event: "chat";
  status: number;
  durationMs: number;
  messageChars?: number;
  historyTurns?: number;
  sources?: number;
  toolUses?: string[];
  errorKind?: string;
  /** Capa y regla del guardarraíl que se activó, si alguno. */
  guardrail?: string;
}

export type ChatLogger = (entry: ChatLogEntry) => void;

const STATUS_BY_KIND: Record<AiErrorKind, number> = {
  unavailable: 503,
  timeout: 503,
  rate_limited: 503,
  auth: 502,
  bad_response: 502,
  not_indexed: 503,
};

/**
 * Handler de `POST /api/chat`: valida el contrato, llama al orquestador y
 * traduce los errores a HTTP. Las dependencias se crean en la primera
 * petición válida para no tocar el modelo con peticiones inválidas.
 */
export function createChatHandler(
  getDependencies: () => AnswerDependencies,
  log: ChatLogger = (entry) => console.info(JSON.stringify(entry)),
) {
  return async function handleChat(request: Request): Promise<Response> {
    const started = Date.now();
    const finish = (status: number, body: unknown, extra: Partial<ChatLogEntry> = {}) => {
      log({ event: "chat", status, durationMs: Date.now() - started, ...extra });
      return Response.json(body, { status });
    };

    const body: unknown = await request.json().catch(() => undefined);
    const parsed = chatApiRequestSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Petición inválida";
      return finish(400, errorBody("invalid_request", message), { errorKind: "invalid_request" });
    }

    const { message, history } = parsed.data;
    const sizes = { messageChars: message.length, historyTurns: history.length };
    const guardrails: GuardrailEvent[] = [];
    try {
      const response = await answerQuestion({ message, history }, getDependencies(), {
        onGuardrail: (event) => guardrails.push(event),
      });
      return finish(200, response, {
        ...sizes,
        guardrail: guardrails.map((g) => `${g.layer}:${g.rule}`).join(",") || undefined,
        sources: response.sources.length,
        toolUses: response.toolUses.map((tool) => tool.name),
      });
    } catch (error) {
      const aiError =
        error instanceof AiError ? error : new AiError("bad_response", { cause: error });
      return finish(STATUS_BY_KIND[aiError.kind], errorBody(aiError.kind, aiError.message), {
        ...sizes,
        errorKind: aiError.kind,
      });
    }
  };
}

function errorBody(kind: string, message: string): ChatApiError {
  return { error: { kind, message } };
}
