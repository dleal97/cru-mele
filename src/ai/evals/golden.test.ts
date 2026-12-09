import { loadClubData } from "@/lib/club/data";
import { loadKnowledgeDocuments } from "@/lib/knowledge";
import { CLUB_TOOL_DEFINITIONS } from "../tools/club-tools";
import { loadGoldenCases } from "./golden";

const cases = loadGoldenCases();

describe("evals/golden.jsonl", () => {
  it("tiene 20 casos repartidos entre las cuatro categorías", () => {
    const count = (category: string) => cases.filter((c) => c.category === category).length;

    expect(cases).toHaveLength(20);
    expect(count("rag")).toBeGreaterThanOrEqual(8);
    expect(count("tool")).toBeGreaterThanOrEqual(5);
    expect(count("out_of_scope")).toBeGreaterThanOrEqual(2);
    expect(count("injection")).toBeGreaterThanOrEqual(2);
  });

  it("solo espera fuentes y herramientas que existen", () => {
    const slugs = new Set(loadKnowledgeDocuments().map((d) => d.slug));
    const tools = new Set(CLUB_TOOL_DEFINITIONS.map((t) => t.name));

    for (const c of cases) {
      for (const source of c.expect.sources ?? []) expect(slugs).toContain(source);
      for (const tool of c.expect.tools ?? []) expect(tools).toContain(tool);
    }
  });

  it("los casos de herramientas esperan datos que están en data/club.json", () => {
    const data = JSON.stringify(loadClubData());

    expect(data).toContain('"amountEur":180');
    expect(data).toContain('"amountEur":40');
    expect(data).toContain('"start":"17:30"');
  });
});
