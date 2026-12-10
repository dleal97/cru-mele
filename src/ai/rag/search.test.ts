import type { IndexedChunk } from "./search";
import { cosineSimilarity, searchChunks } from "./search";

const chunk = (id: string, embedding: number[]): IndexedChunk => ({
  id,
  slug: id,
  title: id,
  section: id,
  text: id,
  embedding,
});

describe("cosineSimilarity", () => {
  it("vale 1 para vectores en la misma dirección y 0 para ortogonales", () => {
    expect(cosineSimilarity([1, 2], [2, 4])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 3])).toBe(0);
  });

  it("vale 0 si un vector es nulo y falla con dimensiones distintas", () => {
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
    expect(() => cosineSimilarity([1], [1, 2])).toThrow(/Dimensiones/);
  });
});

describe("searchChunks", () => {
  const chunks = [
    chunk("a", [1, 0]),
    chunk("b", [0.7, 0.7]),
    chunk("c", [0, 1]),
    chunk("d", [-1, 0]),
  ];

  it("devuelve los k más parecidos en orden descendente", () => {
    const results = searchChunks(chunks, [1, 0.1], 2);

    expect(results.map((r) => r.chunk.id)).toEqual(["a", "b"]);
    expect(results[0]!.score).toBeGreaterThan(results[1]!.score);
  });

  it("no devuelve más fragmentos de los que hay", () => {
    expect(searchChunks(chunks, [1, 0], 10)).toHaveLength(4);
  });
});
