import type { ModelClient } from "../provider/types";

/**
 * `nomic-embed-text` se entrenó con prefijos de tarea distintos para
 * documentos y preguntas, y recupera mejor si se le dan. Otros modelos no
 * los esperan, así que solo se aplican a la familia nomic.
 */
function usesTaskPrefixes(model: string): boolean {
  return model.toLowerCase().includes("nomic");
}

/** Embeddings de fragmentos de la base de conocimiento. */
export function embedDocuments(client: ModelClient, model: string, texts: string[]) {
  const prefix = usesTaskPrefixes(model) ? "search_document: " : "";
  return client.embed(texts.map((text) => prefix + text));
}

/** Embedding de la pregunta de un visitante. */
export async function embedQuery(client: ModelClient, model: string, text: string) {
  const prefix = usesTaskPrefixes(model) ? "search_query: " : "";
  const [vector] = await client.embed([prefix + text]);
  if (!vector) throw new Error("El modelo de embeddings no devolvió vector");
  return vector;
}
