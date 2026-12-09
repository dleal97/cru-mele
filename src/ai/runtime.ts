import { loadClubData } from "@/lib/club/data";
import type { AnswerDependencies } from "./answer";
import { createModelClient, readAiConfig, type AiConfig } from "./provider";
import { createRetriever } from "./rag";

/**
 * Dependencias reales de `answerQuestion`. Las comparten la ruta
 * `/api/chat` y `pnpm eval`, para evaluar exactamente lo que se sirve.
 */
export function createAnswerDependencies(
  config: AiConfig = readAiConfig(),
  now: () => Date = () => new Date(),
): AnswerDependencies {
  const client = createModelClient(config);
  return {
    client,
    retrieve: createRetriever({ client, embeddingModel: config.embeddingModel }),
    clubData: loadClubData(),
    now,
  };
}
