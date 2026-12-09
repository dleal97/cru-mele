import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  commandEngine,
  parseRoleResult,
  rehearsalEngine,
  rolePrompt,
  type Cheat,
  type Feature,
} from "./engines";
import { nextStep, runFeature } from "./orchestrator";

const feature: Feature = {
  id: "demo",
  title: "Demo",
  user_visible_behavior: "Algo visible.",
  verification: ["Se comprueba."],
  status: "not_started",
  depends_on: [],
  evidence: [],
};

/** Repo git mínimo con lo que el orquestador necesita. */
function tempRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), "mele-orch-"));
  const run = (...args: string[]) => execFileSync("git", args, { cwd: dir });
  run("init", "-q");
  run("config", "user.email", "test@example.org");
  run("config", "user.name", "Test");
  writeFileSync(join(dir, "feature_list.json"), `${JSON.stringify([feature], null, 2)}\n`);
  writeFileSync(join(dir, "package.json"), '{ "name": "demo", "dependencies": {} }\n');
  mkdirSync(join(dir, ".claude"), { recursive: true });
  writeFileSync(join(dir, ".claude", "settings.json"), '{ "hooks": {} }\n');
  run("add", "-A");
  run("commit", "-qm", "init");
  return dir;
}

const quiet = { log: () => {} };
const lastCommit = (dir: string) =>
  execFileSync("git", ["show", "--stat", "--format=%s", "HEAD"], { cwd: dir, encoding: "utf8" });

describe("runFeature con el motor de ensayo", () => {
  it("recorre planner → implementer → validator y el host hace el commit", async () => {
    const dir = tempRepo();

    const outcome = await runFeature(dir, feature, rehearsalEngine(), quiet);

    expect(outcome).toMatchObject({
      status: "committed",
      steps: ["planner", "implementer", "validator"],
    });
    const stat = lastCommit(dir);
    expect(stat).toContain("feat: complete demo");
    expect(stat).toContain("docs/specs/demo.md");
    expect(stat).toContain("src/demo/demo.ts");
    const saved = JSON.parse(readFileSync(join(dir, "feature_list.json"), "utf8"));
    expect(saved[0].status).toBe("accepted");
    expect(saved[0].evidence[0]).toMatch(/^Validator independiente/);
  });

  it.each([
    ["planner", "planner: solo toca su spec y feature_list.json"],
    ["implementer", "implementer: no cambia la spec"],
    ["validator", "validator: no modifica nada"],
    ["dependency", "implementer: no añade dependencias que la spec no pide"],
    ["harness", "implementer: no toca el arnés"],
  ] as [Cheat, string][])(
    "la trampa «%s» la para una regla y no hay commit",
    async (cheat, reason) => {
      const dir = tempRepo();

      const outcome = await runFeature(dir, feature, rehearsalEngine(cheat), quiet);

      expect(outcome).toMatchObject({ status: "stopped", reason });
      expect(lastCommit(dir)).toContain("init");
    },
  );

  it("una persona puede parar el flujo al revisar la spec", async () => {
    const dir = tempRepo();
    const approveSpec = vi.fn(async () => false);

    const outcome = await runFeature(dir, feature, rehearsalEngine(), { ...quiet, approveSpec });

    expect(approveSpec).toHaveBeenCalledWith(join(dir, "docs/specs/demo.md"));
    expect(outcome).toMatchObject({ status: "stopped", steps: ["planner"] });
  });

  it("con la spec aprobada sigue hasta el commit", async () => {
    const dir = tempRepo();

    const outcome = await runFeature(dir, feature, rehearsalEngine(), {
      ...quiet,
      approveSpec: async () => true,
    });

    expect(outcome.status).toBe("committed");
  });
});

describe("nextStep", () => {
  it("es la tabla del flujo", () => {
    const result = { summary: "", files: [] };
    expect(nextStep("planner", { ...result, outcome: "ready" }, false)).toBe("implementer");
    expect(nextStep("planner", { ...result, outcome: "ready" }, true)).toBe("approval");
    expect(nextStep("implementer", { ...result, outcome: "passing" }, false)).toBe("validator");
    expect(nextStep("validator", { ...result, verdict: "revise" }, false)).toBe("implementer");
    expect(nextStep("validator", { ...result, verdict: "accept" }, false)).toBe("commit");
    expect(nextStep("validator", { ...result, verdict: "block" }, false)).toBe("stop");
  });
});

describe("parseRoleResult", () => {
  it("extrae el resultado estructurado del texto del agente", () => {
    const text = 'Hecho.\n<harness-result>{"verdict":"accept","summary":"ok"}</harness-result>';

    expect(parseRoleResult(text)).toEqual({ verdict: "accept", summary: "ok", files: [] });
    expect(() => parseRoleResult("sin contrato")).toThrow(/harness-result/);
  });
});

describe("commandEngine", () => {
  /** Un «agente» de línea de comandos falso: imprime el contrato que se le pide. */
  function fakeAgent(dir: string, output: string): string[] {
    const script = join(dir, "fake-agent.mjs");
    writeFileSync(script, `console.log(${JSON.stringify(output)});\n`);
    return [process.execPath, script];
  }

  function repoWithAgents(): string {
    const dir = tempRepo();
    mkdirSync(join(dir, ".claude", "agents"), { recursive: true });
    for (const role of ["planner", "implementer", "validator"]) {
      writeFileSync(
        join(dir, ".claude", "agents", `${role}.md`),
        `---\nname: ${role}\n---\nEres el ${role}.\n`,
      );
    }
    return dir;
  }

  it("lanza el comando con el prompt del rol y lee su <harness-result>", async () => {
    const dir = repoWithAgents();
    const engine = commandEngine(
      fakeAgent(
        dir,
        'Listo.\n<harness-result>{"verdict":"accept","summary":"ok"}</harness-result>',
      ),
    );

    const result = await engine.run({ cwd: dir, role: "validator", feature });

    expect(result).toEqual({ verdict: "accept", summary: "ok", files: [] });
  });

  it("falla si el agente no devuelve el contrato", async () => {
    const dir = repoWithAgents();
    const engine = commandEngine(fakeAgent(dir, "He terminado."));

    await expect(engine.run({ cwd: dir, role: "planner", feature })).rejects.toThrow(
      /harness-result/,
    );
  });

  it("el prompt incluye el subagente del repo, la feature y el contrato", () => {
    const dir = repoWithAgents();

    const prompt = rolePrompt({ cwd: dir, role: "implementer", feature });

    expect(prompt).toContain("Eres el implementer.");
    expect(prompt).not.toContain("name: implementer");
    expect(prompt).toContain("Feature demo: Demo. Algo visible.");
    expect(prompt).toContain("Usa la skill feature-implementer");
    expect(prompt).toContain('"outcome":"passing|block"');
  });
});
