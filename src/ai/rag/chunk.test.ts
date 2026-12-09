import { FICTIONAL_NOTICE, parseKnowledgeDocument } from "@/lib/knowledge";
import { chunkDocument } from "./chunk";

const doc = parseKnowledgeDocument(
  "equipacion",
  `# Equipación\n\n${FICTIONAL_NOTICE}\n\n## Para entrenar\n\nBotas y protector.\n\n## Para jugar\n\nCamiseta oficial.\n\n## Escuela\n\nRopa de deporte.\n`,
);

describe("chunkDocument", () => {
  it("crea un fragmento por sección con ids estables y títulos de contexto", () => {
    const chunks = chunkDocument(doc);

    expect(chunks.map((c) => c.id)).toEqual(["equipacion#0", "equipacion#1", "equipacion#2"]);
    expect(chunks[0]).toEqual({
      id: "equipacion#0",
      slug: "equipacion",
      title: "Equipación",
      section: "Para entrenar",
      text: "Equipación > Para entrenar\n\nBotas y protector.",
    });
  });

  it("no incluye el aviso de datos ficticios", () => {
    expect(chunkDocument(doc).some((c) => c.text.includes(FICTIONAL_NOTICE))).toBe(false);
  });

  it("usa el título del documento para el texto anterior a la primera sección", () => {
    const intro = parseKnowledgeDocument("x", "# Título\n\nIntro.\n\n## Sección\n\nCuerpo.");

    expect(chunkDocument(intro).map((c) => c.section)).toEqual(["Título", "Sección"]);
  });

  it("divide las secciones largas en ventanas con solape", () => {
    const words = Array.from({ length: 25 }, (_, i) => `p${i}`).join(" ");
    const long = parseKnowledgeDocument("largo", `# Largo\n\n## Única\n\n${words}`);

    const chunks = chunkDocument(long, { maxWords: 10, overlapWords: 3 });
    const bodies = chunks.map((c) => c.text.split("\n\n")[1]!.split(" "));

    expect(bodies.map((b) => b.length)).toEqual([10, 10, 10, 4]);
    expect(bodies[1]![0]).toBe("p7");
    expect(bodies.every((b) => b.length <= 10)).toBe(true);
    expect(bodies.at(-1)!.at(-1)).toBe("p24");
  });

  it("rechaza un solape mayor o igual que el fragmento", () => {
    expect(() => chunkDocument(doc, { maxWords: 10, overlapWords: 10 })).toThrow(/solape/);
  });
});
