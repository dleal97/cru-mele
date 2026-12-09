import { stat } from "node:fs/promises";
import { AiError } from "../provider/errors";
import type { ModelClient } from "../provider/types";
import { embedQuery } from "./embeddings";
import { RAG_INDEX_PATH, readRagIndex, type RagIndex } from "./index-file";
import { searchChunks, type SearchResult } from "./search";

export const DEFAULT_TOP_K = 4;

export type Retrieve = (question: string) => Promise<SearchResult[]>;

export interface RetrieverOptions {
  client: ModelClient;
  embeddingModel: string;
  indexPath?: string;
  topK?: number;
}

/**
 * Recuperador de fragmentos. Mantiene el índice en memoria y lo recarga
 * cuando cambia el fichero, para que `pnpm rag:index` surta efecto sin
 * reiniciar la app.
 */
export function createRetriever({
  client,
  embeddingModel,
  indexPath = RAG_INDEX_PATH,
  topK = DEFAULT_TOP_K,
}: RetrieverOptions): Retrieve {
  let cached: { index: RagIndex; mtimeMs: number } | undefined;

  async function currentIndex(): Promise<RagIndex> {
    const mtimeMs = await stat(indexPath).then(
      (info) => info.mtimeMs,
      () => undefined,
    );
    if (mtimeMs === undefined) throw new AiError("not_indexed");
    if (cached?.mtimeMs !== mtimeMs) {
      const index = await readRagIndex(indexPath);
      if (!index) throw new AiError("not_indexed");
      cached = { index, mtimeMs };
    }
    return cached.index;
  }

  return async function retrieve(question) {
    const index = await currentIndex();
    if (index.embeddingModel !== embeddingModel) {
      // Vectores de otro modelo no son comparables: hay que reindexar.
      throw new AiError("not_indexed");
    }
    const vector = await embedQuery(client, embeddingModel, question);
    return searchChunks(index.chunks, vector, topK);
  };
}
