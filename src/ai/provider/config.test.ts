import { DEFAULT_AI_CONFIG, describeAiConfig, readAiConfig } from "./config";

describe("readAiConfig", () => {
  it("usa Ollama local por defecto", () => {
    expect(readAiConfig({})).toEqual({
      baseUrl: "http://localhost:11434/v1",
      apiKey: "ollama",
      chatModel: "qwen2.5:3b",
      embeddingModel: "nomic-embed-text",
      timeoutMs: 60_000,
    });
  });

  it("trata las variables vacías como no definidas", () => {
    expect(readAiConfig({ AI_BASE_URL: "", AI_CHAT_MODEL: "  " })).toEqual(DEFAULT_AI_CONFIG);
  });

  it("aplica los valores del entorno", () => {
    const config = readAiConfig({
      AI_BASE_URL: "http://localhost:1234/v1",
      AI_API_KEY: "secreto",
      AI_CHAT_MODEL: "qwen2.5:7b",
      AI_EMBEDDING_MODEL: "otro-embed",
      AI_TIMEOUT_MS: "120000",
    });

    expect(config).toEqual({
      baseUrl: "http://localhost:1234/v1",
      apiKey: "secreto",
      chatModel: "qwen2.5:7b",
      embeddingModel: "otro-embed",
      timeoutMs: 120_000,
    });
  });

  it.each([
    ["AI_BASE_URL", "ftp://servidor"],
    ["AI_BASE_URL", "no es una url"],
    ["AI_TIMEOUT_MS", "0"],
    ["AI_TIMEOUT_MS", "rápido"],
  ])("rechaza %s=%s nombrando la variable", (variable, value) => {
    expect(() => readAiConfig({ [variable]: value })).toThrow(variable);
  });
});

describe("describeAiConfig", () => {
  it("nunca incluye la clave", () => {
    const visible = describeAiConfig({ ...DEFAULT_AI_CONFIG, apiKey: "secreto" });

    expect(JSON.stringify(visible)).not.toContain("secreto");
    expect(visible.chatModel).toBe("qwen2.5:3b");
  });
});
