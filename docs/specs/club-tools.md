# Feature Implementation Spec: Herramientas del club con function calling

## Source Feature

- `id`: `club-tools`
- `area`: `ai`
- `depends_on`: `knowledge-seed`, `chat-answer` (aceptadas); se apila sobre `rag-answers-cited`
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Dar a Melé datos exactos en vez de recuerdos: tres herramientas de solo
lectura sobre `data/club.json` que el modelo puede pedir (function calling).
`chat-answer` demostró la necesidad: sin ellas el modelo dijo que la cuota
sénior costaba «150 euros» (son 180).

## Non-Goals

- Herramientas que escriban (inscripciones, pagos).
- Encadenar varias rondas de herramientas: con preguntas del club basta una.

## Job Story

Cuando pregunto cuándo juega mi equipo, a qué hora entrena o cuánto cuesta,
quiero el dato exacto del club,
para organizarme sin miedo a que el asistente se lo invente.

## Users And Permissions

- Visitante anónimo: sin cambios. Las herramientas solo leen datos públicos ficticios.

## Acceptance Scenarios

### Scenario 1: próximo partido

Given hoy es 9 de diciembre de 2026
When se pregunta por el próximo partido del sénior masculino
Then el modelo llama a `get_next_match({ teamId: "senior-masculino" })`, recibe el partido del 13 de diciembre contra CR Olivares de Jaén y la respuesta muestra «Datos consultados: Próximo partido del Sénior masculino XV»

### Scenario 2: horarios y cuotas

Given las mismas condiciones
When se pregunta por el horario de la escuela sub-12 o por la cuota sénior
Then se usan `get_training_schedule` o `get_fees` y la respuesta contiene los días, horas o el importe exactos (180 €)

### Scenario 3: parámetros inválidos o herramienta desconocida

Given el modelo pide `get_next_match({ teamId: "veteranos" })` o una herramienta inexistente
When se ejecuta
Then no se lanza ninguna excepción: se registra el error para el modelo y no se muestra como dato consultado

### Scenario 4: sin partidos pendientes

Given un equipo sin partidos futuros
When se pide su próximo partido
Then la herramienta devuelve `match: null` con un aviso y el modelo no inventa uno

### Scenario 5: límite de herramientas

Given el modelo pide más de 3 herramientas en una pregunta
When se ejecutan
Then solo se ejecutan las 3 primeras

### Scenario 6: preguntas sin datos

Given una pregunta de texto («¿qué es el tercer tiempo?»)
When el modelo no pide herramientas
Then la respuesta sigue el camino de RAG de `rag-answers-cited`

## Repository Research

### Files Inspected

- `src/lib/club/` — datos y schema.
- `src/ai/answer.ts` — orquestador con RAG y salida estructurada.
- Sondeo real con Ollama: con herramientas y `response_format` en la misma
  llamada, `qwen2.5:3b` deja de llamar herramientas (0 de 2); con
  herramientas solas acierta herramienta y parámetros (2 de 2) y no llama a
  ninguna para preguntas de texto (1 de 1).

### Existing Patterns To Follow

- Dominio puro en `src/lib`, IA en `src/ai`, dependencias inyectadas.

### Current Gaps

- No hay consultas de dominio ni definiciones de herramientas.

## Technical Approach

Dos llamadas al modelo, en paralelo con la recuperación:

1. **Elección de herramientas**: system prompt corto de herramientas +
   historial + pregunta, con `tools` y `maxTokens: 96` (una llamada a
   herramienta cabe; si el modelo empieza a escribir texto, se corta pronto y
   barato).
2. **Respuesta**: la llamada de `rag-answers-cited` añadiendo los resultados
   dentro de `<datos_del_club>`.

Piezas:

- `src/lib/club/queries.ts`: `findNextMatch`, `findTrainings`, `findFees` (puras, con `now`).
- `src/ai/tools/club-tools.ts`: definiciones JSON Schema, validación zod de
  argumentos, `executeToolCalls(calls, ctx)` → `{ results, uses }`.
- `src/ai/prompts/tools-prompt.ts`: prompt de elección de herramientas versionado.
- `ChatRequest.maxTokens` en el proveedor.
- System prompt 1.2.0: usar `<datos_del_club>` para fechas, horarios e importes.
- `confidence = baja` solo si no hay fuentes **ni** datos consultados.

## Expected File Changes

- `src/lib/club/queries.ts` (+ test) — crear.
- `src/ai/tools/club-tools.ts` (+ test) — crear.
- `src/ai/prompts/tools-prompt.ts` (+ test) — crear.
- `src/ai/prompts/system-prompt.ts` (+ snapshot) — 1.2.0.
- `src/ai/answer.ts` (+ test) — dos fases.
- `src/ai/provider/{types,openai-client}.ts` (+ test) — `maxTokens`.
- `src/app/api/chat/route.ts` — datos del club en las dependencias.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `feature_list.json` (verificación «límite de herramientas»).

## Visual Design Impact

- UI involved: la UI ya pinta «Datos consultados»; se valida con datos reales.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — consultas, herramientas y flujo de dos llamadas.
- `CONSTRAINTS.md`: actualizar — herramientas solo de lectura; máximo 3 por pregunta.
- `AGENTS.md`: no necesario.

## Implementation Plan

1. Consultas de dominio con reloj inyectado.
2. Herramientas: definiciones, validación y ejecución.
3. `maxTokens` en el proveedor.
4. Orquestador en dos fases y prompts.
5. Prueba real con las preguntas de los escenarios 1, 2 y 6.

## Implementation Tasks

- [ ] `queries.ts` y tests (escenarios 1, 2 y 4).
- [ ] `club-tools.ts` y tests (escenarios 3 y 5).
- [ ] `maxTokens` y test.
- [ ] `answerQuestion` en dos fases y tests (escenarios 1 y 6).
- [ ] Prueba real por API y navegador.

## Verification Plan

- `pnpm test` y `./init.sh` → 0.
- API contra Ollama: próximo partido, horario sub-12, cuota sénior y tercer tiempo.

## Evidence To Capture

- Tests, respuestas reales con los datos exactos y latencias.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
