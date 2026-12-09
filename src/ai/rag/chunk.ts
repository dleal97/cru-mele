import { FICTIONAL_NOTICE, type KnowledgeDocument } from "@/lib/knowledge";

export interface Chunk {
  /** `<slug>#<n>`: estable mientras no cambie el documento. */
  id: string;
  slug: string;
  /** Título del documento (la «fuente» que se muestra al visitante). */
  title: string;
  /** Título de la sección `##`, o el del documento si no hay secciones. */
  section: string;
  /** Texto a indexar y a dar al modelo, con su contexto de títulos. */
  text: string;
}

export interface ChunkOptions {
  maxWords: number;
  overlapWords: number;
}

/** Valores de la práctica RAG del módulo 5; los documentos del club son cortos. */
export const DEFAULT_CHUNK_OPTIONS: ChunkOptions = { maxWords: 900, overlapWords: 150 };

/**
 * Trocea un documento por secciones `##`. Cada fragmento lleva delante el
 * título del documento y de la sección, para que tenga sentido por sí solo.
 * Las secciones largas se dividen en ventanas con solape.
 */
export function chunkDocument(
  doc: KnowledgeDocument,
  options: ChunkOptions = DEFAULT_CHUNK_OPTIONS,
): Chunk[] {
  if (options.overlapWords >= options.maxWords) {
    throw new Error("El solape debe ser menor que el tamaño del fragmento");
  }

  const chunks: Chunk[] = [];
  for (const section of splitSections(doc)) {
    for (const window of wordWindows(section.body, options)) {
      chunks.push({
        id: `${doc.slug}#${chunks.length}`,
        slug: doc.slug,
        title: doc.title,
        section: section.title,
        text: `${doc.title} > ${section.title}\n\n${window}`,
      });
    }
  }
  return chunks;
}

interface Section {
  title: string;
  body: string;
}

function splitSections(doc: KnowledgeDocument): Section[] {
  const sections: Section[] = [];
  let current: Section = { title: doc.title, body: "" };

  for (const line of doc.content.split("\n")) {
    if (line.startsWith("# ") || line.trim() === FICTIONAL_NOTICE) continue;
    const heading = line.match(/^##\s+(.+)$/);
    if (heading) {
      sections.push(current);
      current = { title: heading[1]!.trim(), body: "" };
    } else {
      current.body += `${line}\n`;
    }
  }
  sections.push(current);

  return sections
    .map((section) => ({ ...section, body: section.body.trim() }))
    .filter((section) => section.body.length > 0);
}

function wordWindows(text: string, { maxWords, overlapWords }: ChunkOptions): string[] {
  const words = text.split(/\s+/);
  if (words.length <= maxWords) return [text];

  const windows: string[] = [];
  const step = maxWords - overlapWords;
  for (let start = 0; start < words.length; start += step) {
    windows.push(words.slice(start, start + maxWords).join(" "));
    if (start + maxWords >= words.length) break;
  }
  return windows;
}
