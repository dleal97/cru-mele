# Feature Implementation Spec: Configuración del proveedor de modelos

## Source Feature

- `id`: `ai-provider-config`
- `area`: `ai`
- `depends_on`: `bootstrap-stack` (aceptada)
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Crear la única frontera de la app con los modelos: una configuración leída del
entorno (Ollama local por defecto) y un `ModelClient` propio con dos
operaciones, `chat` y `embed`. Detrás usa el SDK `openai` apuntando a cualquier
servidor compatible. Cualquier fallo del proveedor se traduce a un `AiError`
con un `kind` estable y un mensaje en español sin detalles internos. Un cliente
falso permite que el resto del código se pruebe sin red.

## Non-Goals

- Prompts, RAG, herramientas o endpoint de chat.
- Reintentos automáticos (un modelo local caído no se arregla reintentando).
- Streaming.

## Job Story

Cuando alguien clona el proyecto y tiene Ollama arrancado,
quiero que la app use los modelos locales sin configurar nada,
para empezar sin claves ni pagos, y poder cambiar de proveedor con `.env`.

## Users And Permissions

- Desarrollador: configura `AI_*` en `.env` (opcional).
- Código de la app: recibe un `ModelClient`; nunca importa el SDK.

## Acceptance Scenarios

### Scenario 1: valores por defecto

Given un entorno sin variables `AI_*`
When se lee la configuración
Then usa `http://localhost:11434/v1`, `qwen2.5:3b`, `nomic-embed-text` y 60 s de timeout

### Scenario 2: configuración inválida

Given `AI_BASE_URL=ftp://x` o `AI_TIMEOUT_MS=0`
When se lee la configuración
Then falla con un error que nombra la variable

### Scenario 3: proveedor caído

Given el servidor de modelos no responde
When se llama a `chat` o `embed`
Then se lanza `AiError` con `kind: "unavailable"` y el mensaje «El modelo no está disponible…»

### Scenario 4: respuestas del proveedor

Given el servidor devuelve 401, 429, 500 o un timeout
When se llama al cliente
Then el `kind` es `auth`, `rate_limited`, `unavailable` o `timeout`

### Scenario 5: comprobación manual

Given Ollama con los dos modelos
When se ejecuta `pnpm ai:check`
Then imprime la configuración (sin clave), una respuesta corta del chat y la dimensión del embedding

## Repository Research

### Files Inspected

- `.env.example` — variables ya documentadas en el harness.
- `ARCHITECTURE.md` — solo `src/ai/provider` conoce el SDK.
- SDK `openai` 7.x — acepta `baseURL`, `timeout`, `maxRetries` y `fetch`
  inyectable; errores `APIConnectionError`, `APIConnectionTimeoutError`,
  `AuthenticationError`, `RateLimitError`, `APIError`.

### Existing Patterns To Follow

- Validación con zod; errores propios con `name`.

### Current Gaps

- No hay dependencia `openai` ni `tsx` para scripts.

## Technical Approach

- `src/ai/provider/config.ts`: `readAiConfig(env = process.env)` con zod.
  `describeAiConfig` devuelve la config sin `apiKey` para logs.
- `src/ai/provider/types.ts`: `ChatMessage`, `ToolDefinition`, `ToolCall`,
  `ChatRequest` (`messages`, `tools?`, `jsonSchema?`, `temperature?`),
  `ChatResult` (`content`, `toolCalls`), `ModelClient`.
- `src/ai/provider/errors.ts`: `AiError` + `toAiError(error)`.
- `src/ai/provider/openai-client.ts`: `createModelClient(config, { fetch? })`
  con `maxRetries: 0`, mapea respuestas al tipo propio y errores con
  `toAiError`. `jsonSchema` se envía como `response_format: json_schema`.
- `src/ai/testing/fake-client.ts`: `createFakeModelClient` con respuestas
  guionizadas y embeddings deterministas por palabras.
- `scripts/ai-check.ts` y script `ai:check`.

## Expected File Changes

- `src/ai/provider/{config,types,errors,openai-client,index}.ts` — crear.
- `src/ai/provider/*.test.ts` — crear.
- `src/ai/testing/fake-client.ts` (+ test) — crear.
- `scripts/ai-check.ts` — crear.
- `package.json` — `openai`, `tsx`, script `ai:check`.
- `ARCHITECTURE.md`, `docs/technical-discovery.md` — actualizar.

## Visual Design Impact

- UI involved: no.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — módulo `src/ai/provider` y cliente falso.
- `CONSTRAINTS.md`: actualizar — «nada fuera de `src/ai/provider` importa `openai`».
- `AGENTS.md`: no necesario.

## Implementation Plan

1. Tipos, errores y configuración con tests.
2. Cliente OpenAI-compatible con `fetch` inyectado en tests.
3. Cliente falso con test.
4. `ai:check` contra Ollama real.
5. Documentación.

## Implementation Tasks

- [ ] `readAiConfig` y tests de los escenarios 1 y 2.
- [ ] `AiError`/`toAiError` y tests del escenario 4.
- [ ] `createModelClient` y tests con `fetch` falso (éxito, tool calls, embeddings, red caída).
- [ ] `createFakeModelClient` y test.
- [ ] `scripts/ai-check.ts`.
- [ ] Docs y restricción de importación del SDK (regla ESLint).

## Verification Plan

- `pnpm test` y `./init.sh` → 0.
- `pnpm ai:check` contra Ollama local.
- E2E: no aplica (sin flujo de usuario).

## Evidence To Capture

- Tests y salida de `pnpm ai:check`.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
