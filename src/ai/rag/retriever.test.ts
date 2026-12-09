import { mkdtempSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseKnowledgeDocument } from "@/lib/knowledge";
import { createFakeModelClient } from "../testing/fake-client";
import { buildRagIndex } from "./build-index";
import { writeRagIndex } from "./index-file";
import { createRetriever } from "./retriever";

const doc = (slug: string, body: string) =>
  parseKnowledgeDocument(slug, `# ${slug}\n\n## Sección\n\n${body}`);

async function writeIndex(path: string, docs: ReturnType<typeof doc>[], model = "fake") {
  const { index } = await buildRagIndex(docs, createFakeModelClient(), model);
  await writeRagIndex(index, path);
}

const tempIndex = () => join(mkdtempSync(join(tmpdir(), "mele-retriever-")), "index.json");

describe("createRetriever", () => {
  it("devuelve los fragmentos más parecidos a la pregunta", async () => {
    const path = tempIndex();
    await writeIndex(path, [
      doc("equipacion", "botas protector bucal camiseta"),
      doc("cuotas", "transferencia plazos descuento hermanos"),
    ]);
    const retrieve = createRetriever({
      client: createFakeModelClient(),
      embeddingModel: "fake",
      indexPath: path,
      topK: 1,
    });

    const [best] = await retrieve("¿necesito protector bucal y botas?");

    expect(best!.chunk.slug).toBe("equipacion");
  });

  it("escenario 5: lanza not_indexed si no hay índice", async () => {
    const retrieve = createRetriever({
      client: createFakeModelClient(),
      embeddingModel: "fake",
      indexPath: tempIndex(),
    });

    await expect(retrieve("hola")).rejects.toMatchObject({ kind: "not_indexed" });
  });

  it("lanza not_indexed si el índice es de otro modelo de embeddings", async () => {
    const path = tempIndex();
    await writeIndex(path, [doc("club", "contacto")], "otro-modelo");
    const retrieve = createRetriever({
      client: createFakeModelClient(),
      embeddingModel: "fake",
      indexPath: path,
    });

    await expect(retrieve("hola")).rejects.toMatchObject({ kind: "not_indexed" });
  });

  it("escenario 6: recarga el índice cuando cambia el fichero", async () => {
    const path = tempIndex();
    await writeIndex(path, [doc("club", "contacto email")]);
    const retrieve = createRetriever({
      client: createFakeModelClient(),
      embeddingModel: "fake",
      indexPath: path,
    });
    expect((await retrieve("contacto")).map((r) => r.chunk.slug)).toEqual(["club"]);

    await writeIndex(path, [doc("club", "contacto email"), doc("normas", "respeto arbitro")]);
    const later = new Date(Date.now() + 5_000);
    utimesSync(path, later, later);

    expect((await retrieve("respeto al arbitro")).map((r) => r.chunk.slug)).toContain("normas");
  });
});
