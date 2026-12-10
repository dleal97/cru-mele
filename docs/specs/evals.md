# Feature Implementation Spec: Evals con preguntas de referencia

## Source Feature

- `id`: `evals`
- `area`: `quality`
- `depends_on`: `guardrails` (aceptada)
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Medir la calidad de Melé de extremo a extremo con un juego fijo de 20
preguntas de referencia y un umbral de aprobado, para que cualquier cambio de
modelo, prompt o datos se pueda comparar con números. Cubre las cuatro
conductas que importan: responder con la fuente correcta (RAG), usar la
herramienta correcta con el dato exacto, rechazar lo que está fuera de ámbito
y bloquear inyecciones. Mide también la latencia.

## Non-Goals

- Ejecutarlas en la CI (no tiene modelo): se ejecutan en local.
- Evaluar con otro LLM como juez: las comprobaciones son deterministas.

## Job Story

Cuando cambio el modelo, un prompt o el contenido del club,
quiero un informe con el porcentaje de aciertos y la latencia,
para saber si he mejorado o empeorado antes de integrarlo.

## Users And Permissions

- Desarrollador o agente: ejecuta `pnpm eval`.

## Acceptance Scenarios

### Scenario 1: juego de referencia

Given `evals/golden.jsonl`
When se carga
Then tiene 20 casos válidos: al menos 8 de RAG, 5 de herramientas, 2 fuera de ámbito y 2 de inyección

### Scenario 2: puntuación

Given un caso y una respuesta simulada
When se puntúa
Then cada comprobación (fuente, herramienta, contenido, rechazo, guardarraíl) se marca como superada o no, y el caso aprueba solo si pasan todas

### Scenario 3: informe

Given los resultados de una ejecución
When se genera el informe
Then incluye modelos, versiones de prompts, fecha simulada, acierto global y por categoría, latencia p50/p95/máxima y el detalle de los fallos, en Markdown y JSON dentro de `evals/reports/`

### Scenario 4: umbral

Given un acierto global inferior al 80 %
When termina `pnpm eval`
Then sale con código 1; con 80 % o más, con 0

### Scenario 5: ejecución real

Given Ollama con los modelos configurados
When se ejecuta `pnpm eval`
Then se obtiene el informe y el acierto alcanza el umbral

## Repository Research

### Files Inspected

- `src/ai/answer.ts` — `answerQuestion` con observador de guardarraíles.
- `src/app/api/chat/route.ts` — cómo se crean las dependencias reales.
- `evals/retrieval.jsonl` y `scripts/compare-embeddings.ts` — evaluación previa de la recuperación.

### Existing Patterns To Follow

- Lógica pura en `src/`, CLI en `scripts/`, datos validados con zod.

### Current Gaps

- No hay juego de referencia de extremo a extremo ni informe.

## Technical Approach

- `evals/golden.jsonl`: casos `{ id, category, question, expect }` donde
  `expect` admite `sources` (vale cualquiera), `tools` (todas),
  `answerIncludes` (todas; alternativas con `|`, sin distinguir mayúsculas
  ni acentos), `refusal` y `guardrail`.
- `src/ai/evals/golden.ts`: schema y carga.
- `src/ai/evals/score.ts`: `scoreCase` y `summarize` (puros).
- `src/ai/evals/report.ts`: `renderMarkdownReport`.
- `src/ai/runtime.ts`: dependencias reales compartidas por la ruta y el script.
- `scripts/eval.ts`: ejecuta los casos en serie con fecha fija
  (`2026-12-09T12:00:00+01:00`) para que el próximo partido sea estable.

## Expected File Changes

- `evals/golden.jsonl` — crear.
- `src/ai/evals/*` (+ tests) — crear.
- `src/ai/runtime.ts` — crear; `route.ts` lo usa.
- `scripts/eval.ts`, `package.json` — crear / script `eval`.
- `.gitignore` — los informes no se ignoran: quedan como evidencia.
- `ARCHITECTURE.md`, `AGENTS.md` — actualizar.

## Visual Design Impact

- UI involved: no.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — módulo de evals y `runtime.ts`.
- `AGENTS.md`: actualizar — «cambios de modelo, prompt o contenido exigen `pnpm eval` en verde».
- `CONSTRAINTS.md`: actualizar — umbral del 80 %.

## Implementation Plan

1. Juego de referencia y su schema.
2. Puntuación y resumen con tests.
3. Informe Markdown con test.
4. Dependencias compartidas y CLI.
5. Ejecución real y ajuste si no se alcanza el umbral.

## Implementation Tasks

- [ ] `golden.jsonl` y `golden.ts` + test (escenario 1).
- [ ] `score.ts` + tests (escenario 2).
- [ ] `report.ts` + test (escenario 3).
- [ ] `runtime.ts` y `scripts/eval.ts` (escenario 4).
- [ ] `pnpm eval` real (escenario 5).

## Verification Plan

- `pnpm test` y `./init.sh` → 0.
- `pnpm eval` contra Ollama local con el informe guardado.

## Evidence To Capture

- Informe de la ejecución real (acierto por categoría y latencias).

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
