import { MAX_HISTORY } from "@/lib/chat-contract";
import { chatReducer, recentHistory, initialChatState, type ChatMessage } from "./chat-state";

const response = {
  answer: "Respuesta",
  sources: [{ slug: "club", title: "Sobre el club" }],
  toolUses: [],
  confidence: "media" as const,
};

describe("chatReducer", () => {
  it("añade la pregunta y pasa a enviando", () => {
    const state = chatReducer(initialChatState, { type: "sent", question: "Hola" });

    expect(state.status).toBe("sending");
    expect(state.lastQuestion).toBe("Hola");
    expect(state.messages).toEqual([{ id: 1, role: "user", content: "Hola" }]);
  });

  it("añade la respuesta con fuentes y vuelve a reposo", () => {
    const sending = chatReducer(initialChatState, { type: "sent", question: "Hola" });
    const state = chatReducer(sending, { type: "answered", response });

    expect(state.status).toBe("idle");
    expect(state.messages[1]).toEqual({
      id: 2,
      role: "assistant",
      content: "Respuesta",
      sources: response.sources,
      toolUses: [],
      confidence: "media",
    });
  });

  it("guarda el error y lo limpia al reintentar sin duplicar la pregunta", () => {
    const sending = chatReducer(initialChatState, { type: "sent", question: "Hola" });
    const failed = chatReducer(sending, { type: "failed", error: "Caído" });
    const retried = chatReducer(failed, { type: "retried" });

    expect(failed).toMatchObject({ status: "error", error: "Caído" });
    expect(retried).toMatchObject({ status: "sending", error: undefined });
    expect(retried.messages).toHaveLength(1);
  });
});

describe("recentHistory", () => {
  it("convierte los mensajes en turnos de la API", () => {
    const messages: ChatMessage[] = [
      { id: 1, role: "user", content: "Primera" },
      { id: 2, role: "assistant", content: "Uno", sources: [], toolUses: [], confidence: "alta" },
    ];

    expect(recentHistory(messages)).toEqual([
      { role: "user", content: "Primera" },
      { role: "assistant", content: "Uno" },
    ]);
  });

  it(`limita el historial a los últimos ${MAX_HISTORY} turnos`, () => {
    const messages: ChatMessage[] = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1,
      role: "user" as const,
      content: `Pregunta ${i + 1}`,
    }));

    const history = recentHistory(messages);

    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0]?.content).toBe("Pregunta 6");
    expect(history.at(-1)?.content).toBe("Pregunta 15");
  });
});
