import { createHash } from "node:crypto";
import type { KnowledgeDocument } from "@/lib/knowledge";
import type { ModelClient } from "../provider/types";
import { chunkDocument, DEFAULT_CHUNK_OPTIONS, type ChunkOptions } from "./chunk";
import { embedDocuments } from "./embeddings";
import type { RagIndex } from "./index-file";

export interface BuildResult {
  index: RagIndex;
  /** Slugs cuyos embeddings se han calculado en esta ejecución. */
  embedded: string[];
  /** Slugs que han reutilizado los embeddings del índice anterior. */
  reused: string[];
}

/**
 * Construye el índice RAG. Los documentos con el mismo hash que en el índice
 * anterior (y el mismo modelo de embeddings) reutilizan sus vectores.
 */
export async function buildRagIndex(
  documents: KnowledgeDocument[],
  client: ModelClient,
  embeddingModel: string,
  previous?: RagIndex,
  options: ChunkOptions = DEFAULT_CHUNK_OPTIONS,
  now: Date = new Date(),
): Promise<BuildResult> {
  const reusable = previous?.embeddingModel === embeddingModel ? previous : undefined;
  const previousHashes = new Map(reusable?.documents.map((d) => [d.slug, d.hash]));

  const result: BuildResult = {
    index: { version: 1, embeddingModel, createdAt: now.toISOString(), documents: [], chunks: [] },
    embedded: [],
    reused: [],
  };

  for (const doc of documents) {
    const hash = sha256(doc.content);
    result.index.documents.push({ slug: doc.slug, title: doc.title, hash });

    if (previousHashes.get(doc.slug) === hash) {
      result.index.chunks.push(...reusable!.chunks.filter((chunk) => chunk.slug === doc.slug));
      result.reused.push(doc.slug);
      continue;
    }

    const chunks = chunkDocument(doc, options);
    const vectors = await embedDocuments(
      client,
      embeddingModel,
      chunks.map((chunk) => chunk.text),
    );
    chunks.forEach((chunk, i) => result.index.chunks.push({ ...chunk, embedding: vectors[i]! }));
    result.embedded.push(doc.slug);
  }

  return result;
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}
