import type { AnswerDependencies } from "@/ai/answer";
import { createModelClient, readAiConfig } from "@/ai/provider";
import { createRetriever } from "@/ai/rag";
import { loadClubData } from "@/lib/club/data";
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
      clubData: loadClubData(),
      now: () => new Date(),
    };
  }
  return dependencies;
}

export const POST = createChatHandler(getDependencies);
