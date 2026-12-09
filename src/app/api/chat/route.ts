import type { AnswerDependencies } from "@/ai/answer";
import { createAnswerDependencies } from "@/ai/runtime";
import { createChatHandler } from "./handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let dependencies: AnswerDependencies | undefined;

/** Dependencias reales, creadas una vez por proceso. */
function getDependencies(): AnswerDependencies {
  dependencies ??= createAnswerDependencies();
  return dependencies;
}

export const POST = createChatHandler(getDependencies);
