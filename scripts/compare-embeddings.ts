/**
 * Compara modelos de embeddings en la recuperación de la base de conocimiento.
 *   pnpm exec tsx scripts/compare-embeddings.ts nomic-embed-text bge-m3 ...
 * Para cada pregunta de evals/retrieval.jsonl mide si el documento esperado
 * aparece entre los 4 primeros fragmentos (acierto@4) y su rango recíproco.
 */
import "./load-env";
import { readFileSync } from "node:fs";
import { createModelClient, readAiConfig } from "../src/ai/provider";
import { buildRagIndex, embedQuery, searchChunks } from "../src/ai/rag";
import { loadKnowledgeDocuments } from "../src/lib/knowledge";

const K = 4;

interface Case {
  question: string;
  expected: string;
}

async function evaluate(model: string, cases: Case[]) {
  const config = { ...readAiConfig(), embeddingModel: model };
  const client = createModelClient(config);
  const { index } = await buildRagIndex(loadKnowledgeDocuments(), client, model);

  let hits = 0;
  let reciprocalRanks = 0;
  const misses: string[] = [];
  for (const { question, expected } of cases) {
    const vector = await embedQuery(client, model, question);
    const slugs = searchChunks(index.chunks, vector, index.chunks.length).map((r) => r.chunk.slug);
    const rank = slugs.indexOf(expected) + 1;
    reciprocalRanks += rank > 0 ? 1 / rank : 0;
    if (rank > 0 && rank <= K) hits++;
    else misses.push(`${question} (rango ${rank})`);
  }
  return { model, hitRate: hits / cases.length, mrr: reciprocalRanks / cases.length, misses };
}

async function main() {
  const models = process.argv.slice(2);
  const cases: Case[] = readFileSync("evals/retrieval.jsonl", "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  for (const model of models) {
    const { hitRate, mrr, misses } = await evaluate(model, cases);
    console.log(`${model}: acierto@${K} ${(hitRate * 100).toFixed(0)} % · MRR ${mrr.toFixed(2)}`);
    for (const miss of misses) console.log(`  fallo: ${miss}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
