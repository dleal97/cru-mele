import { answerQuestion } from "./answer";
import { AiError } from "./provider/errors";
import { createFakeModelClient, textReply } from "./testing/fake-client";

const now = () => new Date("2026-12-09T17:00:00Z");

describe("answerQuestion", () => {
  it("envía system prompt, historial y pregunta, y devuelve la respuesta", async () => {
    const client = createFakeModelClient([textReply("  Entrenamos dos días por semana.  ")]);

    const response = await answerQuestion(
      {
        message: "¿Cuántos días entrenáis?",
        history: [
          { role: "user", content: "Hola" },
          { role: "assistant", content: "¡Hola! ¿En qué te ayudo?" },
        ],
      },
      { client, now },
    );

    expect(response).toEqual({
      answer: "Entrenamos dos días por semana.",
      sources: [],
      toolUses: [],
      confidence: "media",
    });
    const [request] = client.chatRequests;
    expect(request!.messages.map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(request!.messages[0]).toMatchObject({ content: expect.stringContaining("Eres Melé") });
    expect(request!.messages.at(-1)).toEqual({ role: "user", content: "¿Cuántos días entrenáis?" });
  });

  it("falla con bad_response si el modelo no devuelve texto", async () => {
    const client = createFakeModelClient([textReply("   ")]);

    await expect(answerQuestion({ message: "Hola", history: [] }, { client, now })).rejects.toEqual(
      new AiError("bad_response"),
    );
  });
});
