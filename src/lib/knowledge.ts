import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

/** Carpeta de la base de conocimiento, relativa a la raíz del repo. */
export const KNOWLEDGE_DIR = join(process.cwd(), "knowledge");

/** Línea que todo documento debe incluir: el contenido es inventado. */
export const FICTIONAL_NOTICE = "> Información ficticia para el proyecto Melé.";

/** Documento de la base de conocimiento. */
export interface KnowledgeDocument {
  /** Nombre del fichero sin extensión; id estable de la fuente. */
  slug: string;
  /** Texto del primer encabezado `#`. */
  title: string;
  /** Markdown completo. */
  content: string;
}

/** Lee todos los `.md` de la carpeta, ordenados por slug. */
export function loadKnowledgeDocuments(dir: string = KNOWLEDGE_DIR): KnowledgeDocument[] {
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((file) =>
      parseKnowledgeDocument(basename(file, ".md"), readFileSync(join(dir, file), "utf8")),
    );
}

/** Construye un documento a partir de su slug y su Markdown. */
export function parseKnowledgeDocument(slug: string, content: string): KnowledgeDocument {
  const title = content.match(/^#\s+(.+)$/m)?.[1]?.trim();
  if (!title) throw new Error(`knowledge/${slug}.md no tiene título «# …»`);
  return { slug, title, content };
}
