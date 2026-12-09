import type { Chunk } from "./chunk";

export interface IndexedChunk extends Chunk {
  embedding: number[];
}

export interface SearchResult {
  chunk: IndexedChunk;
  score: number;
}

/** Similitud coseno entre dos vectores; 0 si alguno es nulo. */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error(`Dimensiones distintas: ${a.length} y ${b.length}`);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }
  return normA === 0 || normB === 0 ? 0 : dot / Math.sqrt(normA * normB);
}

/**
 * Los `k` fragmentos más parecidos a la pregunta, de mayor a menor similitud.
 * Con menos de 200 fragmentos, recorrerlos todos en memoria tarda milisegundos.
 */
export function searchChunks(
  chunks: IndexedChunk[],
  queryVector: number[],
  k: number,
): SearchResult[] {
  return chunks
    .map((chunk) => ({ chunk, score: cosineSimilarity(chunk.embedding, queryVector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
