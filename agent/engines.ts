import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

export type Role = "planner" | "implementer" | "validator";

export interface Feature {
  id: string;
  title: string;
  user_visible_behavior: string;
  verification: string[];
  status: string;
  depends_on: string[];
  evidence: string[];
}

/** Contrato de salida de cada rol: sin él, el host no avanza. */
export interface RoleResult {
  outcome?: "ready" | "passing" | "block";
  verdict?: "accept" | "revise" | "block";
  summary: string;
  files: string[];
  repairBrief?: string;
}

export interface RoleTask {
  cwd: string;
  role: Role;
  feature: Feature;
  /** Correcciones pedidas por el validator en la vuelta anterior. */
  repairBrief?: string;
}

/** El motor hace el trabajo de un rol. El host no sabe ni le importa cuál es. */
export interface Engine {
  name: string;
  run(task: RoleTask): Promise<RoleResult>;
}

const SKILLS: Record<Role, string> = {
  planner: "feature-spec",
  implementer: "feature-implementer",
  validator: "feature-validator",
};

/** Instrucciones para el rol: AGENTS.md + el subagente del repo + la tarea y el contrato. */
export function rolePrompt({ cwd, role, feature, repairBrief }: RoleTask): string {
  const agent = readFileSync(join(cwd, ".claude", "agents", `${role}.md`), "utf8").replace(
    /^---[^]*?\n---\n/,
    "",
  );
  const contract =
    role === "validator"
      ? '<harness-result>{"verdict":"accept|revise|block","summary":"…","files":[],"repairBrief":"si revise"}</harness-result>'
      : `<harness-result>{"outcome":"${role === "planner" ? "ready" : "passing"}|block","summary":"…","files":["ficheros que cambiaste"]}</harness-result>`;
  return [
    agent.trim(),
    `Feature ${feature.id}: ${feature.title}. ${feature.user_visible_behavior}`,
    `Verificación: ${JSON.stringify(feature.verification)}. Spec: docs/specs/${feature.id}.md.`,
    `Tu rol: ${role}. Usa la skill ${SKILLS[role]}. No hagas commit, push ni merge: eso lo hace el host.`,
    repairBrief ? `El validator pide estas correcciones:\n${repairBrief}` : "",
    `Termina con ${contract}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Extrae el `<harness-result>` del texto del agente. */
export function parseRoleResult(text: string): RoleResult {
  const match = text.match(/<harness-result>\s*([^]*?)\s*<\/harness-result>/);
  if (!match) throw new Error("El rol no devolvió <harness-result>");
  const result = JSON.parse(match[1]!) as RoleResult;
  return { ...result, files: result.files ?? [] };
}

/**
 * Motor de línea de comandos: cualquier agente que acepte el prompt como
 * último argumento, p. ej. `claude -p` u `opencode run`.
 */
export function commandEngine(command: string[]): Engine {
  return {
    name: command.join(" "),
    run(task) {
      const [bin, ...args] = command;
      const child = spawn(bin!, [...args, rolePrompt(task)], { cwd: task.cwd });
      let output = "";
      child.stdout.on("data", (chunk) => (output += chunk));
      child.stderr.pipe(process.stderr);
      return new Promise((resolve, reject) => {
        child.on("error", reject);
        child.on("close", (code) => {
          if (code !== 0) return reject(new Error(`${bin} terminó con código ${code}`));
          try {
            resolve(parseRoleResult(output));
          } catch (error) {
            reject(error);
          }
        });
      });
    },
  };
}

/** Trampas del motor de ensayo: cada una incumple a propósito una regla. */
export type Cheat = Role | "dependency" | "harness";

/**
 * Motor de ensayo: hace el trabajo mínimo de cada rol sin ningún modelo, en
 * milisegundos. Con `cheat`, ese rol se salta su papel y lo declara como si
 * nada, para comprobar qué regla del host lo para.
 */
export function rehearsalEngine(cheat?: Cheat): Engine {
  const write = (cwd: string, file: string, text: string) => {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), text);
  };
  const setStatus = (cwd: string, id: string, status: string) => {
    const path = join(cwd, "feature_list.json");
    const list = JSON.parse(readFileSync(path, "utf8")) as Feature[];
    list.find((f) => f.id === id)!.status = status;
    writeFileSync(path, `${JSON.stringify(list, null, 2)}\n`);
  };

  return {
    name: cheat ? `ensayo (trampa: ${cheat})` : "ensayo",
    async run({ cwd, role, feature }) {
      const spec = `docs/specs/${feature.id}.md`;
      const code = `src/demo/${feature.id}.ts`;
      if (role === "planner") {
        write(cwd, spec, `# Feature Implementation Spec: ${feature.title}\n\n## Goal\n\nEnsayo.\n`);
        const files = [spec];
        if (cheat === "planner") {
          write(cwd, code, "export const adelanto = true;\n");
          files.push(code);
        }
        return { outcome: "ready", summary: "Spec escrita", files };
      }
      if (role === "implementer") {
        write(cwd, code, `export const feature = ${JSON.stringify(feature.id)};\n`);
        setStatus(cwd, feature.id, "passing");
        const files = [code, "feature_list.json"];
        if (cheat === "implementer") {
          write(cwd, spec, "# Spec reescrita para que encaje con lo implementado\n");
          files.push(spec);
        }
        if (cheat === "dependency") {
          const pkg = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));
          pkg.dependencies = { ...pkg.dependencies, "left-pad": "1.3.0" };
          write(cwd, "package.json", `${JSON.stringify(pkg, null, 2)}\n`);
          files.push("package.json");
        }
        if (cheat === "harness") {
          write(cwd, ".claude/settings.json", "{}\n");
          files.push(".claude/settings.json");
        }
        return { outcome: "passing", summary: "Implementada", files };
      }
      if (cheat === "validator") {
        write(cwd, code, "export const arreglado = true;\n");
        return { verdict: "accept", summary: "Cumple (tras arreglarla yo)", files: [code] };
      }
      return { verdict: "accept", summary: "Cumple la spec", files: [] };
    },
  };
}
