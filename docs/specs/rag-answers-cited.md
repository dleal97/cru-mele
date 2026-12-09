# Feature Implementation Spec: Respuestas con RAG y fuentes citadas

## Source Feature

- `id`: `rag-answers-cited`
- `area`: `ai`
- `depends_on`: `rag-index`, `chat-answer` (aceptadas)
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Hacer que Melé responda con la base de conocimiento: antes de llamar al
modelo, recuperar los 4 fragmentos más parecidos a la pregunta, dárselos
delimitados como datos y pedir una salida estructurada (JSON Schema) con la
respuesta, los documentos usados y la confianza. El servidor valida esa salida
con zod y solo muestra fuentes que se hayan recuperado de verdad.

`chat-answer` dejó la prueba de por qué hace falta: sin RAG el modelo explicó
el «tercer tiempo» como un periodo de juego.

## Non-Goals

- Herramientas con datos del club (`club-tools`).
- Filtro de inyección de entrada (`guardrails`); aquí solo se delimitan los datos.
- Reordenar resultados (re-ranking) o búsqueda híbrida.

## Job Story

Cuando pregunto algo del club,
quiero una respuesta basada en sus documentos y ver de cuáles sale,
para fiarme de ella o ir a leer la fuente.

## Users And Permissions

- Visitante anónimo: sin cambios.

## Acceptance Scenarios

### Scenario 1: respuesta con fuentes

Given el índice generado y una pregunta sobre equipación
When se responde
Then el modelo recibe los fragmentos dentro de `<documentos>` y la respuesta incluye la fuente «Equipación»

### Scenario 2: fuente inventada

Given el modelo cita un documento que no se recuperó
When el servidor valida la salida
Then esa fuente se descarta y no llega a la UI

### Scenario 3: salida inválida

Given el modelo devuelve algo que no cumple el schema
When se valida
Then se responde 502 `bad_response` sin inventar nada

### Scenario 4: sin fuentes

Given una respuesta sin fuentes válidas
When se construye la respuesta
Then `confidence` es `baja`

### Scenario 5: índice ausente

Given que no se ha ejecutado `pnpm rag:index`
When llega una pregunta
Then se responde 503 con `kind: "not_indexed"` y el mensaje «Falta indexar la base de conocimiento…»

### Scenario 6: índice actualizado

Given la app arrancada
When se vuelve a ejecutar `pnpm rag:index`
Then la siguiente pregunta usa el índice nuevo sin reiniciar

## Repository Research

### Files Inspected

- `src/ai/answer.ts` — orquestador donde entra la recuperación.
- `src/ai/rag` — `readRagIndex`, `embedQuery`, `searchChunks`.
- `src/ai/prompts/system-prompt.ts` — versión 1.0.0.
- `src/ai/provider/types.ts` — `jsonSchema` en `ChatRequest`.

### Existing Patterns To Follow

- Dependencias inyectadas en `AnswerDependencies`; cliente falso.

### Current Gaps

- No hay recuperador ni schema de salida del modelo.

## Technical Approach

- `src/ai/rag/retriever.ts`: `createRetriever({ client, embeddingModel, indexPath })`
  con caché del índice que se recarga si cambia la fecha de modificación del
  fichero; lanza `AiError("not_indexed")` si no existe.
- `src/ai/model-output.ts`: schema zod `{ answer, sources: string[], confidence }`
  y su JSON Schema para `response_format`.
- `answerQuestion`: recupera, construye el mensaje del usuario con
  `<documentos><documento id="slug" titulo="…">…</documento></documentos>` y
  la pregunta, llama con `jsonSchema`, valida, filtra fuentes y ajusta la
  confianza.
- System prompt 1.1.0: reglas de uso de documentos y formato JSON.

## Expected File Changes

- `src/ai/rag/retriever.ts` (+ test) — crear.
- `src/ai/model-output.ts` (+ test) — crear.
- `src/ai/answer.ts` (+ test) — modificar.
- `src/ai/prompts/system-prompt.ts` (+ snapshot) — modificar (1.1.0).
- `src/ai/provider/errors.ts` — nuevo `kind` `not_indexed`.
- `src/app/api/chat/route.ts`, `handler.ts` — recuperador real y 503.
- `ARCHITECTURE.md`, `CONSTRAINTS.md` — actualizar.

## Visual Design Impact

- UI involved: la UI ya pinta «Fuentes»; solo se valida con datos reales.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — recuperador y salida estructurada.
- `CONSTRAINTS.md`: actualizar — «solo se muestran fuentes recuperadas»; «los fragmentos van delimitados y se tratan como datos».
- `AGENTS.md`: no necesario.

## Implementation Plan

1. Schema de salida del modelo.
2. Recuperador con caché e índice ausente.
3. Orquestador con RAG y prompt 1.1.0.
4. Ruta real y prueba con Ollama, incluida la pregunta del «tercer tiempo».

## Implementation Tasks

- [ ] `model-output.ts` y tests.
- [ ] `retriever.ts` y tests (escenarios 5 y 6).
- [ ] `answerQuestion` con RAG y tests (escenarios 1 a 4).
- [ ] Prompt 1.1.0 y snapshot.
- [ ] Prueba real y captura «después del RAG».

## Verification Plan

- `pnpm test` y `./init.sh` → 0.
- API y navegador contra Ollama con 3 preguntas de texto.

## Evidence To Capture

- Tests, respuestas reales con fuentes, comparación antes/después.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
