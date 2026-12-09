import { TOOLS_PROMPT_VERSION, buildToolsPrompt } from "./tools-prompt";

describe("buildToolsPrompt", () => {
  it("coincide con el snapshot de la versión actual", () => {
    expect(TOOLS_PROMPT_VERSION).toBe("1.0.0");
    expect(buildToolsPrompt({ now: new Date("2026-12-09T17:00:00Z") })).toMatchSnapshot();
  });

  it("nombra las tres herramientas", () => {
    const prompt = buildToolsPrompt({ now: new Date() });

    for (const name of ["get_next_match", "get_training_schedule", "get_fees"]) {
      expect(prompt).toContain(name);
    }
  });
});
