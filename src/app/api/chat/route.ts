import type { AnswerDependencies } from "@/ai/answer";
import { createModelClient, readAiConfig } from "@/ai/provider";
import { createChatHandler } from "./handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let dependencies: AnswerDependencies | undefined;

/** Dependencias reales, creadas una vez por proceso. */
function getDependencies(): AnswerDependencies {
  dependencies ??= { client: createModelClient(readAiConfig()), now: () => new Date() };
  return dependencies;
}

export const POST = createChatHandler(getDependencies);
