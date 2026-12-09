import { MODEL_OUTPUT_JSON_SCHEMA, parseModelOutput } from "./model-output";

describe("parseModelOutput", () => {
  it("acepta una salida válida", () => {
    const content = JSON.stringify({ answer: "Sí.", sources: ["equipacion"], confidence: "alta" });

    expect(parseModelOutput(content)).toEqual({
      answer: "Sí.",
      sources: ["equipacion"],
      confidence: "alta",
    });
  });

  it.each([
    ["vacía", null],
    ["que no es JSON", "Claro, te cuento"],
    ["sin respuesta", JSON.stringify({ answer: " ", sources: [], confidence: "alta" })],
    [
      "con confianza desconocida",
      JSON.stringify({ answer: "x", sources: [], confidence: "total" }),
    ],
  ])("rechaza una salida %s", (_case, content) => {
    expect(parseModelOutput(content)).toBeUndefined();
  });
});

describe("MODEL_OUTPUT_JSON_SCHEMA", () => {
  it("describe los tres campos obligatorios", () => {
    expect(MODEL_OUTPUT_JSON_SCHEMA.schema).toMatchObject({
      type: "object",
      required: ["answer", "sources", "confidence"],
    });
  });
});
