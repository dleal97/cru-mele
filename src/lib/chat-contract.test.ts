import {
  MAX_HISTORY,
  MAX_MESSAGE_CHARS,
  chatApiRequestSchema,
  chatApiResponseSchema,
} from "./chat-contract";

describe("chatApiRequestSchema", () => {
  it("acepta un mensaje y rellena el historial vacío", () => {
    expect(chatApiRequestSchema.parse({ message: "  Hola  " })).toEqual({
      message: "Hola",
      history: [],
    });
  });

  it.each([
    ["vacío", { message: "   " }],
    ["demasiado largo", { message: "a".repeat(MAX_MESSAGE_CHARS + 1) }],
    [
      "con demasiado historial",
      {
        message: "Hola",
        history: Array.from({ length: MAX_HISTORY + 1 }, () => ({ role: "user", content: "x" })),
      },
    ],
    ["con un rol desconocido", { message: "Hola", history: [{ role: "system", content: "x" }] }],
  ])("rechaza un mensaje %s", (_case, body) => {
    expect(chatApiRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("chatApiResponseSchema", () => {
  it("valida una respuesta completa", () => {
    const response = {
      answer: "Entrena los martes.",
      sources: [{ slug: "entrenamientos", title: "Entrenamientos" }],
      toolUses: [{ name: "get_training_schedule", label: "Horario del sénior masculino" }],
      confidence: "alta",
    };

    expect(chatApiResponseSchema.parse(response)).toEqual(response);
  });

  it("rechaza una confianza desconocida", () => {
    const response = { answer: "x", sources: [], toolUses: [], confidence: "total" };

    expect(chatApiResponseSchema.safeParse(response).success).toBe(false);
  });
});
