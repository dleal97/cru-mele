import type { AnswerDependencies } from "@/ai/answer";
import { createModelClient, readAiConfig } from "@/ai/provider";
import { createRetriever } from "@/ai/rag";
import { createChatHandler } from "./handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let dependencies: AnswerDependencies | undefined;

/** Dependencias reales, creadas una vez por proceso. */
function getDependencies(): AnswerDependencies {
  if (!dependencies) {
    const config = readAiConfig();
    const client = createModelClient(config);
    dependencies = {
      client,
      retrieve: createRetriever({ client, embeddingModel: config.embeddingModel }),
      now: () => new Date(),
    };
  }
  return dependencies;
}

export const POST = createChatHandler(getDependencies);
