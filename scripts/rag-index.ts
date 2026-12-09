/**
 * Indexa la base de conocimiento para el RAG.
 *   pnpm rag:index
 * Trocea knowledge/*.md, genera embeddings con el modelo configurado y guarda
 * .cache/rag-index.json. Los documentos sin cambios reutilizan su embedding.
 */
import "./load-env";
import { AiError, createModelClient, readAiConfig } from "../src/ai/provider";
import { buildRagIndex, RAG_INDEX_PATH, readRagIndex, writeRagIndex } from "../src/ai/rag";
import { loadKnowledgeDocuments } from "../src/lib/knowledge";

async function main() {
  const config = readAiConfig();
  const documents = loadKnowledgeDocuments();
  const previous = await readRagIndex();
  const started = Date.now();

  const { index, embedded, reused } = await buildRagIndex(
    documents,
    createModelClient(config),
    config.embeddingModel,
    previous,
  );
  await writeRagIndex(index);

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`Modelo de embeddings: ${config.embeddingModel}`);
  console.log(`Documentos: ${documents.length} · fragmentos: ${index.chunks.length}`);
  console.log(
    embedded.length === 0
      ? "Sin cambios: se han reutilizado todos los embeddings."
      : `Indexados: ${embedded.join(", ")}${reused.length ? ` · reutilizados: ${reused.length}` : ""}`,
  );
  console.log(`Índice guardado en ${RAG_INDEX_PATH} (${seconds} s)`);
}

main().catch((error: unknown) => {
  console.error(error instanceof AiError ? `Error (${error.kind}): ${error.message}` : error);
  process.exit(1);
});
