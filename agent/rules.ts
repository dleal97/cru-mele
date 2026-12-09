/**
 * Reglas del host: lo que en el módulo 4 era una frase en una skill aquí es
 * código. Se comprueban con Git después de cada rol; si una falla, no hay commit.
 */
import type { Role, RoleResult } from "./engines";

export interface RuleContext {
  role: Role;
  /** Ficheros que cambiaron durante el rol, según Git. */
  touched: string[];
  result: RoleResult;
  spec: string;
  /** Estado de la feature en feature_list.json después del rol. */
  status: string | undefined;
  /** Contenido de la spec (para saber qué ficheros autoriza a cambiar). */
  specText: string;
}

export type Rule = [name: string, passes: (c: RuleContext) => boolean];

/** Ficheros del arnés que ningún rol puede tocar: los cambia una persona. */
const HARNESS_FILES = [
  /^\.env/,
  /^\.github\//,
  /^\.claude\/(settings\.json|hooks\/)/,
  /^\.opencode\//,
  /^opencode\.json$/,
  /^AGENTS\.md$/,
  /^agent\//,
];

/** Dependencias: solo si la spec las nombra en «Expected File Changes». */
const DEPENDENCY_FILES = ["package.json", "pnpm-lock.yaml"];

const specAllows = (specText: string, file: string) => {
  const section = specText.split(/^## Expected File Changes$/m)[1]?.split(/^## /m)[0] ?? "";
  return section.includes(`\`${file}\``);
};

export const rules: Record<Role | "all", Rule[]> = {
  planner: [
    [
      "solo toca su spec y feature_list.json",
      (c) => c.touched.every((file) => file === c.spec || file === "feature_list.json"),
    ],
  ],
  implementer: [
    ["no cambia la spec", (c) => !c.touched.includes(c.spec)],
    ["deja la feature en passing", (c) => c.status === "passing"],
  ],
  validator: [["no modifica nada", (c) => c.touched.length === 0]],
  all: [
    ["declara todo lo que cambia", (c) => c.touched.every((file) => c.result.files.includes(file))],
    // Reglas propias de Melé (no estaban en el mini-harness del curso):
    [
      "no toca el arnés",
      (c) => c.touched.every((file) => !HARNESS_FILES.some((pattern) => pattern.test(file))),
    ],
    [
      "no añade dependencias que la spec no pide",
      (c) =>
        c.touched
          .filter((file) => DEPENDENCY_FILES.includes(file))
          .every((file) => specAllows(c.specText, file)),
    ],
  ],
};

/** La primera regla que incumple el rol, o `undefined` si las cumple todas. */
export function brokenRule(c: RuleContext): string | undefined {
  return [...rules[c.role], ...rules.all].find(([, passes]) => !passes(c))?.[0];
}
