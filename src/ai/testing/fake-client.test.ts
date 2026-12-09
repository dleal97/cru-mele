import { AiError } from "../provider/errors";
import { createFakeModelClient, fakeEmbedding, textReply, toolCallReply } from "./fake-client";

describe("createFakeModelClient", () => {
  it("devuelve las respuestas en orden y registra las peticiones", async () => {
    const client = createFakeModelClient([
      toolCallReply("get_fees", { category: "senior" }),
      textReply("Hola"),
    ]);

    const first = await client.chat({ messages: [{ role: "user", content: "¿Cuánto cuesta?" }] });
    const second = await client.chat({ messages: [{ role: "user", content: "Gracias" }] });

    expect(first.toolCalls[0]).toEqual({
      id: "call-get_fees",
      name: "get_fees",
      arguments: '{"category":"senior"}',
    });
    expect(second.content).toBe("Hola");
    expect(client.chatRequests).toHaveLength(2);
  });

  it("lanza el AiError guionizado", async () => {
    const client = createFakeModelClient([new AiError("unavailable")]);

    await expect(client.chat({ messages: [] })).rejects.toMatchObject({ kind: "unavailable" });
  });

  it("falla si se acaban las respuestas", async () => {
    await expect(createFakeModelClient().chat({ messages: [] })).rejects.toThrow(
      /no quedan respuestas/,
    );
  });
});

describe("fakeEmbedding", () => {
  it("es determinista e ignora mayúsculas y acentos", () => {
    expect(fakeEmbedding("Cuotas del CLUB")).toEqual(fakeEmbedding("cuotás del club"));
  });

  it("acerca textos que comparten palabras", () => {
    const query = fakeEmbedding("horario entrenamiento escuela");
    const similar = fakeEmbedding("el entrenamiento de la escuela tiene horario");
    const different = fakeEmbedding("cuota anual de socio");
    const dot = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + value * b[i]!, 0);

    expect(dot(query, similar)).toBeGreaterThan(dot(query, different));
  });
});
