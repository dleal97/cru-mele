/**
 * Orquestador de Melé: el proceso de desarrollo escrito en código (módulo 6).
 *
 * 1 · El flujo es una tabla: quién va después lo decide el host, no una skill.
 * 2 · Las reglas son código (`rules.ts`): se comprueban con Git tras cada rol.
 * 3 · El bucle lanza el rol, comprueba sus reglas y pasa al siguiente. Solo el
 *     host marca `accepted` y hace commit, y solo con lo que tocaron los roles.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Engine, Feature, Role, RoleResult } from "./engines";
import { commit, snapshot, touchedSince } from "./git";
import { brokenRule } from "./rules";

type Step = Role | "approval" | "commit" | "stop";

export interface RunOptions {
  /** Revisión humana de la spec antes de implementar. Sin ella, no se pregunta. */
  approveSpec?: (specPath: string) => Promise<boolean>;
  log?: (line: string) => void;
}

export type RunOutcome =
  | { status: "committed"; hash: string; steps: Role[] }
  | { status: "stopped"; reason: string; steps: Role[] };

/** Planner, y hasta tres vueltas de implementer y validator. Más: decide una persona. */
const MAX_ROLE_RUNS = 7;

export function nextStep(role: Role, result: RoleResult, humanApproval: boolean): Step {
  if (result.outcome === "block" || result.verdict === "block") return "stop";
  if (role === "planner") return humanApproval ? "approval" : "implementer";
  if (role === "implementer") return "validator";
  return result.verdict === "accept" ? "commit" : "implementer";
}

export async function runFeature(
  cwd: string,
  feature: Feature,
  engine: Engine,
  { approveSpec, log = console.log }: RunOptions = {},
): Promise<RunOutcome> {
  const spec = `docs/specs/${feature.id}.md`;
  const touchedByRoles = new Set<string>();
  const steps: Role[] = [];
  let step: Step = "planner";
  let previous: RoleResult | undefined;

  while (step !== "commit") {
    if (step === "stop")
      return { status: "stopped", reason: `${steps.at(-1)} bloquea: ${previous?.summary}`, steps };
    if (step === "approval") {
      const approved = await approveSpec!(join(cwd, spec));
      log(approved ? "  ✓ spec aprobada por una persona" : "  ■ spec rechazada por una persona");
      if (!approved) return { status: "stopped", reason: "La persona no aprueba la spec", steps };
      step = "implementer";
      continue;
    }
    if (steps.length >= MAX_ROLE_RUNS) {
      return {
        status: "stopped",
        reason: `${MAX_ROLE_RUNS} pasos sin terminar: decide una persona`,
        steps,
      };
    }

    const role: Role = step;
    log(`▶ ${role} (${engine.name})`);
    const before = snapshot(cwd);
    const result = await engine.run({ cwd, role, feature, repairBrief: previous?.repairBrief });
    const touched = touchedSince(cwd, before);
    steps.push(role);

    const broken = brokenRule({
      role,
      touched,
      result,
      spec,
      status: statusOf(cwd, feature.id),
      specText: readOptional(join(cwd, spec)),
    });
    if (broken) {
      log(`  ✕ ${role}: ${broken} (ha tocado: ${touched.join(", ") || "nada"})`);
      return { status: "stopped", reason: `${role}: ${broken}`, steps };
    }
    log(`  ✓ ${role} → ${result.verdict ?? result.outcome}: ${result.summary}`);
    touched.forEach((file) => touchedByRoles.add(file));
    previous = result;
    step = nextStep(role, result, Boolean(approveSpec));
  }

  markAccepted(cwd, feature.id, previous!.summary);
  const hash = commit(
    cwd,
    [...touchedByRoles, "feature_list.json"],
    `feat: complete ${feature.id}`,
  );
  log(`✔ ${feature.id} aceptada · commit ${hash}`);
  return { status: "committed", hash, steps };
}

export const readFeatures = (cwd: string): Feature[] =>
  JSON.parse(readFileSync(join(cwd, "feature_list.json"), "utf8"));

const statusOf = (cwd: string, id: string) => readFeatures(cwd).find((f) => f.id === id)?.status;

/** La aceptación la escribe el host, nunca un rol. */
function markAccepted(cwd: string, id: string, summary: string) {
  const list = readFeatures(cwd);
  const feature = list.find((f) => f.id === id)!;
  feature.status = "accepted";
  feature.evidence = [...feature.evidence, `Validator independiente (orquestador): ${summary}`];
  writeFileSync(join(cwd, "feature_list.json"), `${JSON.stringify(list, null, 2)}\n`);
}

function readOptional(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}
