# Constraints

Reglas duraderas que cualquier agente o persona debe respetar. Cada una nace
de una feature y tiene un test o un mecanismo que la vigila.

| Regla                                                                                                | Origen           | Cómo se vigila                                  |
| ---------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------- |
| Ningún dato personal real (teléfonos, DNI, emails fuera de `example.org`) en `knowledge/` ni `data/` | `knowledge-seed` | `src/lib/knowledge.test.ts`                     |
| Todo documento de `knowledge/` lleva título `#` y el aviso de datos ficticios                        | `knowledge-seed` | `src/lib/knowledge.test.ts`                     |
| `data/club.json` valida contra `src/lib/club/schema.ts` y no tiene referencias rotas                 | `knowledge-seed` | `src/lib/club/data.test.ts`                     |
| Las fechas de partido llevan zona horaria explícita                                                  | `knowledge-seed` | schema zod (`z.iso.datetime({ offset: true })`) |
| Ningún secreto en el repo; `.env*` no se lee ni se versiona                                          | harness          | `.gitignore`, hook `block-env`, gitleaks en CI  |
