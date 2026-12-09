import { ChatRequestError, postChat } from "./chat-client";

const respond = (status: number, body: unknown) =>
  (async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    })) as typeof fetch;

const validAnswer = {
  answer: "Los martes y jueves.",
  sources: [],
  toolUses: [{ name: "get_training_schedule", label: "Horario del sénior masculino" }],
  confidence: "alta",
};

describe("postChat", () => {
  it("envía la pregunta y devuelve la respuesta validada", async () => {
    let sent: RequestInit | undefined;
    const fetchImpl = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      sent = init;
      return new Response(JSON.stringify(validAnswer), { status: 200 });
    }) as typeof fetch;

    const answer = await postChat({ message: "¿Cuándo entrena?", history: [] }, fetchImpl);

    expect(answer).toEqual(validAnswer);
    expect(sent?.method).toBe("POST");
    expect(JSON.parse(String(sent?.body))).toEqual({ message: "¿Cuándo entrena?", history: [] });
  });

  it("usa el mensaje de error del servidor", async () => {
    const fetchImpl = respond(503, {
      error: { kind: "unavailable", message: "Ollama no responde." },
    });

    await expect(postChat({ message: "Hola" }, fetchImpl)).rejects.toThrow("Ollama no responde.");
  });

  it("usa un mensaje genérico si el error no tiene formato", async () => {
    await expect(postChat({ message: "Hola" }, respond(404, "Not found"))).rejects.toThrow(
      /No he podido responder/,
    );
  });

  it("rechaza respuestas que no cumplen el contrato", async () => {
    const fetchImpl = respond(200, { answer: "x", sources: "nada" });

    await expect(postChat({ message: "Hola" }, fetchImpl)).rejects.toBeInstanceOf(ChatRequestError);
  });

  it("informa de la falta de conexión", async () => {
    const offline = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;

    await expect(postChat({ message: "Hola" }, offline)).rejects.toThrow(/Sin conexión/);
  });
});
