import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { z } from "zod";

/** Ruta por defecto del índice generado (ignorada por git). */
export const RAG_INDEX_PATH = join(process.cwd(), ".cache", "rag-index.json");

const ragIndexSchema = z.object({
  version: z.literal(1),
  embeddingModel: z.string(),
  createdAt: z.string(),
  documents: z.array(z.object({ slug: z.string(), title: z.string(), hash: z.string() })),
  chunks: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
      section: z.string(),
      text: z.string(),
      embedding: z.array(z.number()),
    }),
  ),
});

export type RagIndex = z.infer<typeof ragIndexSchema>;

/** Lee el índice; `undefined` si no existe todavía. Falla si está corrupto. */
export async function readRagIndex(path: string = RAG_INDEX_PATH): Promise<RagIndex | undefined> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  const parsed = ragIndexSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) throw new Error(`Índice RAG inválido en ${path}: ejecuta pnpm rag:index`);
  return parsed.data;
}

export async function writeRagIndex(index: RagIndex, path: string = RAG_INDEX_PATH): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(index));
}
