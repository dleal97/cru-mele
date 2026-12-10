import OpenAI from "openai";
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
} from "openai/resources/chat/completions";
import type { AiConfig } from "./config";
import { AiError, toAiError } from "./errors";
import type { ChatMessage, ChatRequest, ChatResult, ModelClient } from "./types";

export interface ModelClientOptions {
  /** `fetch` alternativo; los tests lo usan para simular el servidor. */
  fetch?: typeof fetch;
}

/**
 * Cliente de modelos para cualquier servidor compatible con la API de OpenAI
 * (Ollama, LM Studio, OpenAI…). Es el único módulo que conoce el SDK.
 */
export function createModelClient(config: AiConfig, options: ModelClientOptions = {}): ModelClient {
  const sdk = new OpenAI({
    baseURL: config.baseUrl,
    apiKey: config.apiKey,
    timeout: config.timeoutMs,
    // Un modelo local caído no se arregla reintentando: fallar rápido y claro.
    maxRetries: 0,
    fetch: options.fetch,
  });

  return {
    async chat(request: ChatRequest): Promise<ChatResult> {
      const params: ChatCompletionCreateParamsNonStreaming = {
        model: config.chatModel,
        messages: request.messages.map(toSdkMessage),
        temperature: request.temperature,
        max_tokens: request.maxTokens,
      };
      if (request.tools?.length) {
        params.tools = request.tools.map((tool) => ({
          type: "function",
          function: { name: tool.name, description: tool.description, parameters: tool.parameters },
        }));
      }
      if (request.jsonSchema) {
        params.response_format = {
          type: "json_schema",
          json_schema: {
            name: request.jsonSchema.name,
            schema: request.jsonSchema.schema,
            strict: true,
          },
        };
      }

      const completion = await sdk.chat.completions.create(params).catch((error) => {
        throw toAiError(error);
      });
      const message = completion.choices[0]?.message;
      if (!message) throw new AiError("bad_response");

      return {
        content: message.content ?? null,
        toolCalls: (message.tool_calls ?? [])
          .filter((call) => call.type === "function")
          .map((call) => ({
            id: call.id,
            name: call.function.name,
            arguments: call.function.arguments,
          })),
      };
    },

    async embed(texts: string[]): Promise<number[][]> {
      if (texts.length === 0) return [];
      const response = await sdk.embeddings
        .create({ model: config.embeddingModel, input: texts })
        .catch((error) => {
          throw toAiError(error);
        });
      const vectors = [...response.data]
        .sort((a, b) => a.index - b.index)
        .map((item) => item.embedding);
      if (vectors.length !== texts.length) throw new AiError("bad_response");
      return vectors;
    },
  };
}

function toSdkMessage(message: ChatMessage): ChatCompletionMessageParam {
  switch (message.role) {
    case "system":
    case "user":
      return { role: message.role, content: message.content };
    case "assistant":
      return {
        role: "assistant",
        content: message.content,
        tool_calls: message.toolCalls?.length
          ? message.toolCalls.map((call) => ({
              id: call.id,
              type: "function" as const,
              function: { name: call.name, arguments: call.arguments },
            }))
          : undefined,
      };
    case "tool":
      return { role: "tool", tool_call_id: message.toolCallId, content: message.content };
  }
}
