# Feature Implementation Spec: Interfaz de chat responsive

## Source Feature

- `id`: `chat-ui`
- `area`: `chat`
- `depends_on`: `bootstrap-stack` (aceptada)
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Construir la pantalla de chat de Melé siguiendo `DESIGN.md`: cabecera con el
aviso de datos ficticios, estado vacío con preguntas sugeridas, mensajes del
visitante y de Melé, indicador de espera, error con reintento, y bajo cada
respuesta las fuentes citadas y los datos consultados. La UI habla con
`POST /api/chat` mediante un contrato zod compartido; el endpoint llega en
`chat-answer`, así que aquí se prueba con un envío inyectado.

## Non-Goals

- El endpoint `/api/chat` y cualquier llamada a modelos.
- Persistir el historial entre recargas.
- Streaming de tokens.

## Job Story

Cuando tengo una duda sobre el club desde el móvil,
quiero escribirla o tocar una pregunta sugerida y ver la respuesta con su origen,
para resolverla sin esperar a que me contesten por mensaje.

## Users And Permissions

- Visitante anónimo: escribe mensajes; no hay cuentas.

## Acceptance Scenarios

### Scenario 1: estado vacío

Given la página recién cargada
When no hay mensajes
Then se ve el saludo, cuatro preguntas sugeridas y la etiqueta «Datos ficticios»

### Scenario 2: enviar y recibir

Given el estado vacío
When el visitante toca una sugerencia o escribe y pulsa Enter
Then aparece su mensaje, «Melé está pensando…», y después la respuesta con «Fuentes» y «Datos consultados» si los hay

### Scenario 3: envío bloqueado

Given el campo vacío o una respuesta en curso
When el visitante intenta enviar
Then el botón está deshabilitado y no se hace ninguna petición

### Scenario 4: error con reintento

Given el servidor responde con error
When termina la petición
Then se muestra el mensaje de error del servidor y un botón «Reintentar» que repite la misma pregunta

### Scenario 5: responsive

Given 390×844 y 1280×800
When se carga la página
Then el chat ocupa una columna legible, sin scroll horizontal y sin errores de consola

## Repository Research

### Files Inspected

- `DESIGN.md` — componentes, tokens y accesibilidad.
- `src/app/page.tsx`, `src/app/globals.css` — cabecera provisional y tokens.
- `docs/domain-model.md` — forma de la Respuesta.

### Existing Patterns To Follow

- Tests `.tsx` en jsdom con Testing Library; dependencias inyectadas.

### Current Gaps

- No existe contrato de API ni componentes.

## Technical Approach

- `src/lib/chat-contract.ts`: schemas zod de `ChatApiRequest`
  (`message`, `history`), `ChatApiResponse` (`answer`, `sources[]`,
  `toolUses[]` con `name` y `label` legible, `confidence`) y `ChatApiError`; límites
  `MAX_MESSAGE_CHARS = 500` y `MAX_HISTORY = 10`.
- `src/components/chat/chat-client.ts`: `postChat(request, fetchImpl)`
  valida la respuesta y lanza `ChatRequestError` con el mensaje del servidor
  o uno genérico.
- `src/components/chat/`: `Chat` (cliente, `useReducer`), `MessageList`,
  `Composer`, `Suggestions`; estilos en `Chat.module.css`.
- `Chat` recibe `send` por props (por defecto `postChat`) para probarlo sin red.

## Expected File Changes

- `src/lib/chat-contract.ts` (+ test) — crear.
- `src/components/chat/*` (+ tests) — crear.
- `src/app/page.tsx` (+ test) — usar `Chat`.
- `src/app/globals.css` — ajustes de layout.
- `ARCHITECTURE.md` — módulos nuevos.

## Visual Design Impact

- UI involved: sí.
- Design source: `DESIGN.md`.
- Screens or states affected: vacío, enviando, respuesta, error.
- New design artifact required: no; capturas en `docs/screenshots/`.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — contrato de chat y componentes.
- `CONSTRAINTS.md`: actualizar — la UI solo pinta fuentes y herramientas que vienen del contrato validado.
- `AGENTS.md`: no necesario.

## Implementation Plan

1. Contrato zod con tests.
2. `postChat` con tests.
3. Componentes y estilos con tests de los escenarios 1 a 4.
4. Página, capturas en navegador (escenario 5).

## Implementation Tasks

- [ ] `chat-contract.ts` y tests.
- [ ] `chat-client.ts` y tests.
- [ ] Componentes, reducer y estilos.
- [ ] Tests de componente.
- [ ] Validación en navegador a 390×844 y 1280×800.

## Verification Plan

- `pnpm test` y `./init.sh` → 0.
- Playwright contra `pnpm dev` con `/api/chat` interceptado: estados vacío y respuesta en los dos tamaños, consola sin errores.
- E2E persistente: no hay harness E2E en el repo; la validación en navegador queda registrada como evidencia.

## Evidence To Capture

- Tests, capturas y salida de consola.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
