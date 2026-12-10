# Constraints

Reglas duraderas que cualquier agente o persona debe respetar. Cada una nace
de una feature y tiene un test o un mecanismo que la vigila.

| Regla                                                                                                                   | Origen               | Cómo se vigila                                         |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------ |
| Ningún dato personal real (teléfonos, DNI, emails fuera de `example.org`) en `knowledge/` ni `data/`                    | `knowledge-seed`     | `src/lib/knowledge.test.ts`                            |
| Todo documento de `knowledge/` lleva título `#` y el aviso de datos ficticios                                           | `knowledge-seed`     | `src/lib/knowledge.test.ts`                            |
| `data/club.json` valida contra `src/lib/club/schema.ts` y no tiene referencias rotas                                    | `knowledge-seed`     | `src/lib/club/data.test.ts`                            |
| Las fechas de partido llevan zona horaria explícita                                                                     | `knowledge-seed`     | schema zod (`z.iso.datetime({ offset: true })`)        |
| Ningún secreto en el repo; `.env*` no se lee ni se versiona                                                             | harness              | `.gitignore`, hook `block-env`, gitleaks en CI         |
| Solo `src/ai/provider` importa el SDK `openai`; el resto usa `ModelClient`                                              | `ai-provider-config` | regla `no-restricted-imports` de ESLint                |
| Los tests nunca llaman a un modelo ni a la red: usan `createFakeModelClient` o un `fetch` falso                         | `ai-provider-config` | revisión del validator; la CI no tiene modelo          |
| La UI solo pinta respuestas, fuentes y datos que pasan `chatApiResponseSchema`                                          | `chat-ui`            | `src/components/chat/chat-client.test.ts`              |
| Toda feature con UI se valida en navegador a 390×844 y 1280×800 sin errores de consola                                  | harness              | evidencia en `feature_list.json` y `docs/screenshots/` |
| Los logs de `/api/chat` registran tamaños y duración, nunca el texto del visitante                                      | `chat-answer`        | `src/app/api/chat/handler.test.ts`                     |
| Cambiar un prompt exige subir su versión y actualizar el snapshot                                                       | `chat-answer`        | `src/ai/prompts/system-prompt.test.ts`                 |
| Solo se muestran fuentes que se recuperaron para esa pregunta                                                           | `rag-answers-cited`  | `citedSources` en `src/ai/answer.test.ts`              |
| Los fragmentos y la pregunta van dentro de `<documentos>` / tras `Pregunta:` y no pueden abrir ni cerrar esas etiquetas | `rag-answers-cited`  | `buildUserMessage` en `src/ai/answer.test.ts`          |
| La salida del modelo se valida con zod antes de usarla                                                                  | `rag-answers-cited`  | `src/ai/model-output.test.ts`                          |
| Las herramientas del modelo son de solo lectura y se ejecutan como mucho 3 por pregunta                                 | `club-tools`         | `src/ai/tools/club-tools.test.ts`                      |
| Fechas, horarios e importes salen de `data/club.json` vía herramientas, nunca del texto libre del modelo                | `club-tools`         | prompt 1.2.0 y evals                                   |
| Un mensaje con inyección detectada no llega al modelo ni al recuperador                                                 | `guardrails`         | `src/ai/answer.test.ts`                                |
| Ninguna respuesta contiene frases del system prompt ni del prompt de herramientas                                       | `guardrails`         | `leaksPrompt` en `src/ai/guardrails.test.ts`           |
| El historial que envía el cliente se sanea antes de llegar al modelo                                                    | `guardrails`         | `sanitizeHistory`                                      |
| Cambios de modelo, prompt o contenido requieren `pnpm eval` ≥ 80 % con informe en la PR                                 | `evals`              | `scripts/eval.ts` (código de salida)                   |
