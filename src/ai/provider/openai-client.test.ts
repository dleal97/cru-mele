import { DEFAULT_AI_CONFIG } from "./config";
import { AiError } from "./errors";
import { createModelClient } from "./openai-client";

/** `fetch` falso que responde con `status` y `body`, y guarda las peticiones. */
function fakeFetch(status: number, body: unknown) {
  const requests: { url: string; body: Record<string, unknown> }[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ url: String(input), body: JSON.parse(String(init?.body ?? "{}")) });
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  return { fetchImpl, requests };
}

const completion = (message: Record<string, unknown>) => ({
  id: "chatcmpl-1",
  object: "chat.completion",
  created: 0,
  model: "qwen2.5:3b",
  choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", ...message } }],
});

describe("createModelClient · chat", () => {
  it("envía modelo, mensajes, herramientas y schema, y devuelve el texto", async () => {
    const { fetchImpl, requests } = fakeFetch(200, completion({ content: "¡Hola!" }));
    const client = createModelClient(DEFAULT_AI_CONFIG, { fetch: fetchImpl });

    const result = await client.chat({
      messages: [
        { role: "system", content: "Eres Melé" },
        { role: "user", content: "Hola" },
      ],
      tools: [{ name: "get_fees", description: "Cuotas", parameters: { type: "object" } }],
      jsonSchema: { name: "respuesta", schema: { type: "object" } },
      temperature: 0,
      maxTokens: 64,
    });

    expect(result).toEqual({ content: "¡Hola!", toolCalls: [] });
    expect(requests[0]!.url).toBe("http://localhost:11434/v1/chat/completions");
    expect(requests[0]!.body).toMatchObject({
      model: "qwen2.5:3b",
      temperature: 0,
      max_tokens: 64,
      messages: [
        { role: "system", content: "Eres Melé" },
        { role: "user", content: "Hola" },
      ],
      tools: [{ type: "function", function: { name: "get_fees" } }],
      response_format: { type: "json_schema", json_schema: { name: "respuesta", strict: true } },
    });
  });

  it("devuelve las llamadas a herramientas del modelo", async () => {
    const { fetchImpl } = fakeFetch(
      200,
      completion({
        content: null,
        tool_calls: [
          {
            id: "c1",
            type: "function",
            function: { name: "get_next_match", arguments: '{"teamId":"senior-masculino"}' },
          },
        ],
      }),
    );
    const client = createModelClient(DEFAULT_AI_CONFIG, { fetch: fetchImpl });

    const result = await client.chat({
      messages: [{ role: "user", content: "¿Próximo partido?" }],
    });

    expect(result.toolCalls).toEqual([
      { id: "c1", name: "get_next_match", arguments: '{"teamId":"senior-masculino"}' },
    ]);
  });

  it("serializa el historial con llamadas y resultados de herramientas", async () => {
    const { fetchImpl, requests } = fakeFetch(200, completion({ content: "ok" }));
    const client = createModelClient(DEFAULT_AI_CONFIG, { fetch: fetchImpl });

    await client.chat({
      messages: [
        {
          role: "assistant",
          content: null,
          toolCalls: [{ id: "c1", name: "get_fees", arguments: "{}" }],
        },
        { role: "tool", toolCallId: "c1", content: '{"amountEur":180}' },
      ],
    });

    expect(requests[0]!.body.messages).toEqual([
      {
        role: "assistant",
        content: null,
        tool_calls: [
          { id: "c1", type: "function", function: { name: "get_fees", arguments: "{}" } },
        ],
      },
      { role: "tool", tool_call_id: "c1", content: '{"amountEur":180}' },
    ]);
  });

  it.each([
    [401, "auth"],
    [429, "rate_limited"],
    [500, "unavailable"],
    [400, "bad_response"],
  ])("traduce HTTP %i a AiError «%s»", async (status, kind) => {
    const { fetchImpl } = fakeFetch(status, { error: { message: "detalle interno" } });
    const client = createModelClient(DEFAULT_AI_CONFIG, { fetch: fetchImpl });

    const error = await client.chat({ messages: [] }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AiError);
    expect(error).toMatchObject({ kind });
    expect((error as Error).message).not.toContain("detalle interno");
  });

  it("traduce un servidor caído a «unavailable»", async () => {
    const failing = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    const client = createModelClient(DEFAULT_AI_CONFIG, { fetch: failing });

    await expect(client.chat({ messages: [] })).rejects.toMatchObject({
      kind: "unavailable",
      message: expect.stringContaining("Ollama"),
    });
  });

  it("traduce un timeout a «timeout»", async () => {
    const slow = ((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      })) as typeof fetch;
    const client = createModelClient({ ...DEFAULT_AI_CONFIG, timeoutMs: 20 }, { fetch: slow });

    await expect(client.chat({ messages: [] })).rejects.toMatchObject({ kind: "timeout" });
  });
});

describe("createModelClient · embed", () => {
  it("devuelve un vector por texto en el orden de entrada", async () => {
    const { fetchImpl, requests } = fakeFetch(200, {
      object: "list",
      model: "nomic-embed-text",
      data: [
        { object: "embedding", index: 1, embedding: [0, 1] },
        { object: "embedding", index: 0, embedding: [1, 0] },
      ],
    });
    const client = createModelClient(DEFAULT_AI_CONFIG, { fetch: fetchImpl });

    const vectors = await client.embed(["uno", "dos"]);

    expect(vectors).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(requests[0]!.body).toMatchObject({ model: "bge-m3", input: ["uno", "dos"] });
  });

  it("no llama al servidor sin textos", async () => {
    const { fetchImpl, requests } = fakeFetch(200, {});
    const client = createModelClient(DEFAULT_AI_CONFIG, { fetch: fetchImpl });

    expect(await client.embed([])).toEqual([]);
    expect(requests).toHaveLength(0);
  });
});
