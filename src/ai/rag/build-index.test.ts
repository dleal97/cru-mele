import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseKnowledgeDocument } from "@/lib/knowledge";
import { createFakeModelClient } from "../testing/fake-client";
import { buildRagIndex } from "./build-index";
import { embedQuery } from "./embeddings";
import { readRagIndex, writeRagIndex } from "./index-file";

const docs = [
  parseKnowledgeDocument(
    "cuotas",
    "# Cuotas\n\n## Pagos\n\nTransferencia.\n\n## Descuentos\n\nHermanos.",
  ),
  parseKnowledgeDocument("normas", "# Normas\n\n## Respeto\n\nAl árbitro no se le discute."),
];

describe("buildRagIndex", () => {
  it("indexa todos los fragmentos con su embedding", async () => {
    const client = createFakeModelClient();

    const { index, embedded, reused } = await buildRagIndex(docs, client, "fake-embed");

    expect(index.chunks.map((c) => c.id)).toEqual(["cuotas#0", "cuotas#1", "normas#0"]);
    expect(index.chunks.every((c) => c.embedding.length > 0)).toBe(true);
    expect(index.documents.map((d) => d.slug)).toEqual(["cuotas", "normas"]);
    expect({ embedded, reused }).toEqual({ embedded: ["cuotas", "normas"], reused: [] });
  });

  it("solo recalcula los documentos que han cambiado", async () => {
    const first = await buildRagIndex(docs, createFakeModelClient(), "fake-embed");
    const changed = [
      docs[0]!,
      parseKnowledgeDocument("normas", "# Normas\n\n## Respeto\n\nNuevo."),
    ];
    const client = createFakeModelClient();

    const second = await buildRagIndex(changed, client, "fake-embed", first.index);

    expect(second.reused).toEqual(["cuotas"]);
    expect(second.embedded).toEqual(["normas"]);
    expect(client.embedCalls).toEqual([["Normas > Respeto\n\nNuevo."]]);
    expect(second.index.chunks.map((c) => c.id)).toEqual(["cuotas#0", "cuotas#1", "normas#0"]);
  });

  it("lo recalcula todo si cambia el modelo de embeddings", async () => {
    const first = await buildRagIndex(docs, createFakeModelClient(), "modelo-a");

    const second = await buildRagIndex(docs, createFakeModelClient(), "modelo-b", first.index);

    expect(second.embedded).toEqual(["cuotas", "normas"]);
    expect(second.index.embeddingModel).toBe("modelo-b");
  });

  it("aplica los prefijos de tarea solo a modelos nomic", async () => {
    const client = createFakeModelClient();

    await buildRagIndex(docs.slice(1), client, "nomic-embed-text");
    await embedQuery(client, "nomic-embed-text", "¿Puedo discutir?");
    await embedQuery(client, "otro", "¿Puedo discutir?");

    expect(client.embedCalls[0]![0]).toMatch(/^search_document: /);
    expect(client.embedCalls[1]).toEqual(["search_query: ¿Puedo discutir?"]);
    expect(client.embedCalls[2]).toEqual(["¿Puedo discutir?"]);
  });
});

describe("readRagIndex / writeRagIndex", () => {
  it("guarda y recupera el índice", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "mele-rag-")), "sub", "index.json");
    const { index } = await buildRagIndex(docs, createFakeModelClient(), "fake-embed");

    await writeRagIndex(index, path);

    expect(await readRagIndex(path)).toEqual(index);
  });

  it("devuelve undefined si no existe y falla si está corrupto", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mele-rag-"));
    const corrupt = join(dir, "corrupto.json");
    writeFileSync(corrupt, '{"version":2}');

    expect(await readRagIndex(join(dir, "no-existe.json"))).toBeUndefined();
    await expect(readRagIndex(corrupt)).rejects.toThrow(/pnpm rag:index/);
  });
});
