/**
 * Orquestador de Melé por línea de comandos.
 *
 *   pnpm agent --demo --rehearsal                 flujo completo con el motor de ensayo
 *   pnpm agent --demo --cheat dependency          una trampa: ¿qué regla la para?
 *   pnpm agent --demo --rehearsal --approve-spec  una persona aprueba la spec
 *   pnpm agent <feature-id> --engine "claude -p"  con un agente real
 *
 * Trabaja siempre en una copia desechable del repo: tu checkout no se toca.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { commandEngine, rehearsalEngine, type Cheat, type Engine, type Feature } from "./engines";
import { readFeatures, runFeature } from "./orchestrator";

const DEMO_FEATURE: Feature = {
  id: "harness-demo",
  title: "Feature de demostración del orquestador",
  user_visible_behavior: "Existe un módulo de ejemplo en src/demo/.",
  verification: ["El módulo existe y exporta el id de la feature."],
  status: "not_started",
  depends_on: [],
  evidence: [],
};

function option(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
}

/** Copia desechable: lo commiteado más los cambios sin commitear del checkout. */
function workingCopy(project: string): string {
  const copy = join(mkdtempSync(join(tmpdir(), "mele-agent-")), "repo");
  execFileSync("git", ["clone", "-q", project, copy]);
  const diff = execFileSync("git", ["diff", "HEAD", "--binary"], {
    cwd: project,
    encoding: "utf8",
  });
  if (diff)
    execFileSync("git", ["apply", "--whitespace=nowarn"], { cwd: copy, input: `${diff}\n` });
  return copy;
}

function nextReady(features: Feature[]): Feature | undefined {
  const accepted = new Set(features.filter((f) => f.status === "accepted").map((f) => f.id));
  return features.find(
    (f) => f.status !== "accepted" && f.depends_on.every((id) => accepted.has(id)),
  );
}

async function ask(question: string): Promise<boolean> {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await terminal.question(`${question} (s/n) `);
  terminal.close();
  return /^s/i.test(answer.trim());
}

async function main() {
  const args = process.argv.slice(2);
  const project = resolve(option(args, "--project") ?? ".");
  const cheat = option(args, "--cheat") as Cheat | undefined;
  const command = option(args, "--engine");
  const engine: Engine =
    args.includes("--rehearsal") || cheat
      ? rehearsalEngine(cheat)
      : commandEngine((command ?? "claude -p").split(" "));

  const copy = workingCopy(project);
  console.log(`Copia de trabajo: ${copy}\n`);

  if (args.includes("--demo")) {
    const features = [...readFeatures(copy), DEMO_FEATURE];
    writeFileSync(join(copy, "feature_list.json"), `${JSON.stringify(features, null, 2)}\n`);
    execFileSync("git", ["commit", "-qam", "chore: add demo feature"], { cwd: copy });
  }

  const features = readFeatures(copy);
  const id = args.find((arg, i) => !arg.startsWith("--") && !args[i - 1]?.startsWith("--"));
  const feature = args.includes("--demo")
    ? DEMO_FEATURE
    : id
      ? features.find((f) => f.id === id)
      : nextReady(features);
  if (!feature) {
    console.error(id ? `No existe la feature ${id}` : "No quedan features listas");
    process.exit(1);
  }

  const outcome = await runFeature(copy, feature, engine, {
    approveSpec: args.includes("--approve-spec")
      ? (spec) => ask(`¿Apruebas la spec ${spec}?`)
      : undefined,
  });
  if (outcome.status === "stopped") {
    console.log(
      `\n■ El host para aquí: ${outcome.reason}. No hay commit. Lo hecho está en ${copy}`,
    );
    process.exitCode = 1;
  } else {
    console.log(`\nCompruébalo: git -C ${copy} show --stat HEAD`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
