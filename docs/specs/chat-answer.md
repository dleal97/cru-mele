# Feature Implementation Spec: Endpoint de chat con prompt versionado

## Source Feature

- `id`: `chat-answer`
- `area`: `chat`
- `depends_on`: `ai-provider-config`, `chat-ui` (aceptadas)
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Conectar la UI con el modelo: `POST /api/chat` valida la petición contra el
contrato, construye los mensajes con un system prompt versionado (fórmula del
módulo 2: rol, tarea, contexto, audiencia y formato), llama al `ModelClient`
y devuelve una respuesta que cumple `chatApiResponseSchema`. Los errores del
modelo se traducen a códigos HTTP y mensajes claros. La lógica vive en un
orquestador puro (`answerQuestion`) para que RAG, herramientas y
guardarraíles se añadan después como etapas.

## Non-Goals

- Recuperación de fragmentos y fuentes (`rag-answers-cited`).
- Herramientas (`club-tools`) y guardarraíles (`guardrails`).
- Streaming.

## Job Story

Cuando escribo una pregunta en el chat,
quiero recibir una respuesta del modelo en español y en el tono del club,
para resolver mi duda sin salir de la página.

## Users And Permissions

- Visitante anónimo: llama a `POST /api/chat`; sin autenticación.

## Acceptance Scenarios

### Scenario 1: respuesta

Given el modelo disponible
When se envía `{ message, history }` válido
Then responde 200 con `answer`, `sources: []`, `toolUses: []` y `confidence`

### Scenario 2: entrada inválida

Given un cuerpo que no es JSON, un mensaje vacío o de más de 500 caracteres, o más de 10 turnos
When se envía
Then responde 400 con `error.kind = "invalid_request"` sin llamar al modelo

### Scenario 3: modelo caído o lento

Given el modelo devuelve `unavailable` o `timeout`
When se envía una pregunta válida
Then responde 503 con el mensaje de `AiError`; con `bad_response`, 502

### Scenario 4: prompt versionado

Given el system prompt
When se construye para una fecha
Then incluye la versión, la fecha de hoy en España y las reglas de comportamiento, y un snapshot detecta cualquier cambio no intencionado

### Scenario 5: observabilidad sin datos personales

Given cualquier petición
When termina
Then se registra una línea JSON con duración, estado y tamaño del mensaje, nunca su texto

## Repository Research

### Files Inspected

- `src/lib/chat-contract.ts` — contrato de petición y respuesta.
- `src/ai/provider` — `ModelClient`, `AiError`.
- `src/components/chat/chat-client.ts` — espera `{ error: { kind, message } }` en errores.

### Existing Patterns To Follow

- Dependencias inyectadas; cliente falso en tests; tests `.ts` en Node.

### Current Gaps

- No existe la ruta `src/app/api/chat` ni prompts.

## Technical Approach

- `src/ai/prompts/system-prompt.ts`: `SYSTEM_PROMPT_VERSION` y
  `buildSystemPrompt({ now })`.
- `src/ai/answer.ts`: `answerQuestion(input, deps)` → `ChatApiResponse`.
  `deps = { client, now }`. `confidence` = `media` mientras no haya fuentes.
- `src/app/api/chat/handler.ts`: `createChatHandler(getDeps, log)` → función
  `(Request) => Promise<Response>` con validación, mapa de errores y log.
- `src/app/api/chat/route.ts`: `POST` con dependencias reales
  (`createModelClient(readAiConfig())`), runtime Node, sin caché.

## Expected File Changes

- `src/ai/prompts/system-prompt.ts` (+ test con snapshot) — crear.
- `src/ai/answer.ts` (+ test) — crear.
- `src/app/api/chat/handler.ts` (+ test), `route.ts` — crear.
- `ARCHITECTURE.md`, `CONSTRAINTS.md` — actualizar.

## Visual Design Impact

- UI involved: no cambia la UI; se valida el flujo completo en navegador.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — orquestador y ruta.
- `CONSTRAINTS.md`: actualizar — «los logs no contienen el texto del visitante».
- `AGENTS.md`: no necesario.

## Implementation Plan

1. Prompt versionado con snapshot.
2. Orquestador con cliente falso.
3. Handler HTTP con tests de 200, 400, 502 y 503 y del log.
4. Ruta real y prueba en navegador contra Ollama.

## Implementation Tasks

- [ ] `buildSystemPrompt` y test.
- [ ] `answerQuestion` y test.
- [ ] `createChatHandler` y tests.
- [ ] `route.ts`.
- [ ] Prueba manual en navegador.

## Verification Plan

- `pnpm test` y `./init.sh` → 0.
- `pnpm dev` + `curl` y navegador contra Ollama: una pregunta real respondida.
- Con Ollama apagado: 503 con el mensaje claro.

## Evidence To Capture

- Tests, respuesta real, latencia, error con el modelo apagado.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
