import {
  chatApiErrorSchema,
  chatApiResponseSchema,
  type ChatApiRequest,
  type ChatApiResponse,
} from "@/lib/chat-contract";

const GENERIC_ERROR = "No he podido responder. Inténtalo de nuevo en unos segundos.";

/** Error de una petición de chat con un mensaje listo para mostrar. */
export class ChatRequestError extends Error {
  constructor(message: string = GENERIC_ERROR) {
    super(message);
    this.name = "ChatRequestError";
  }
}

export type SendChat = (request: ChatApiRequest) => Promise<ChatApiResponse>;

/** Envía una pregunta a `/api/chat` y valida la respuesta contra el contrato. */
export async function postChat(
  request: ChatApiRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<ChatApiResponse> {
  let response: Response;
  try {
    response = await fetchImpl("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    throw new ChatRequestError("Sin conexión con el servidor. Revisa tu red.");
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = chatApiErrorSchema.safeParse(body);
    throw new ChatRequestError(error.success ? error.data.error.message : undefined);
  }

  const parsed = chatApiResponseSchema.safeParse(body);
  if (!parsed.success) throw new ChatRequestError();
  return parsed.data;
}
