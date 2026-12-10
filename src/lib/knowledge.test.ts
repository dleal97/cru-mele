import { FICTIONAL_NOTICE, loadKnowledgeDocuments, parseKnowledgeDocument } from "./knowledge";

const documents = loadKnowledgeDocuments();

describe("base de conocimiento", () => {
  it("tiene al menos 8 documentos", () => {
    expect(documents.length).toBeGreaterThanOrEqual(8);
  });

  it.each(documents.map((doc) => [doc.slug, doc]))(
    "%s tiene título y el aviso de datos ficticios",
    (_slug, doc) => {
      expect(doc.title.length).toBeGreaterThan(0);
      expect(doc.content).toContain(FICTIONAL_NOTICE);
    },
  );

  it.each(documents.map((doc) => [doc.slug, doc]))(
    "%s no contiene datos personales",
    (_slug, doc) => {
      const phone = /(\+34\s?)?[6789]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}/;
      const dni = /\b\d{8}[A-HJ-NP-TV-Z]\b/;
      const emails = doc.content.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [];

      expect(doc.content).not.toMatch(phone);
      expect(doc.content).not.toMatch(dni);
      expect(emails.every((email) => email.endsWith("@example.org"))).toBe(true);
    },
  );
});

describe("parseKnowledgeDocument", () => {
  it("toma el título del primer encabezado", () => {
    expect(parseKnowledgeDocument("x", "Intro\n\n# Mi título\n\n## Otro").title).toBe("Mi título");
  });

  it("falla si no hay título", () => {
    expect(() => parseKnowledgeDocument("sin-titulo", "Solo texto")).toThrow(/sin-titulo/);
  });
});
