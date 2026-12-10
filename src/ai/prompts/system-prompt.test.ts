import { SYSTEM_PROMPT_VERSION, buildSystemPrompt, formatSpanishDate } from "./system-prompt";

const now = new Date("2026-12-09T17:00:00Z");

describe("buildSystemPrompt", () => {
  it("coincide con el snapshot de la versión actual", () => {
    expect(SYSTEM_PROMPT_VERSION).toBe("1.2.0");
    expect(buildSystemPrompt({ now })).toMatchSnapshot();
  });

  it("incluye la fecha de hoy y la regla de no inventar", () => {
    const prompt = buildSystemPrompt({ now });

    expect(prompt).toContain("Hoy es miércoles, 9 de diciembre de 2026.");
    expect(prompt).toContain("Nunca inventes horarios, fechas, importes ni normas.");
  });
});

describe("formatSpanishDate", () => {
  it("usa la zona horaria de España", () => {
    expect(formatSpanishDate(new Date("2026-12-31T23:30:00Z"))).toBe("viernes, 1 de enero de 2027");
  });
});
