import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Solo src/ai/provider conoce el SDK de modelos (ver ARCHITECTURE.md).
    files: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
    ignores: ["src/ai/provider/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "openai", message: "Usa ModelClient de @/ai/provider." }],
          patterns: [{ group: ["openai/*"], message: "Usa ModelClient de @/ai/provider." }],
        },
      ],
    },
  },
  {
    ignores: ["coverage/**", ".next/**", "out/**", "node_modules/**", "next-env.d.ts", ".cache/**"],
  },
];

export default eslintConfig;
