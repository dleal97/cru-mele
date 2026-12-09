# Feature Implementation Spec: Bootstrap técnico

## Source Feature

- `id`: `bootstrap-stack`
- `area`: `bootstrap`
- `depends_on`: —
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Dejar el repositorio arrancando como app Next.js 15 (App Router) con
TypeScript estricto, pnpm y Node 22, y convertir `./init.sh` en el gate real de
calidad: install, lint, formato, tipos, tests y build, sin arrancar servidores.
La página `/` muestra solo una cabecera provisional; el chat llega en
`chat-ui`.

## Non-Goals

- Interfaz de chat, endpoint de API, modelos, RAG o datos del club.
- Dependencias de IA (`openai`, `zod`): las añaden las features que las usan.
- Despliegue.

## Job Story

Cuando un agente o una persona abre el repositorio,
quiero ejecutar un único comando que instale y verifique todo,
para saber si la base está sana antes de añadir trabajo.

## Users And Permissions

- Desarrollador o agente: ejecuta `./init.sh`, `pnpm dev` y los scripts de
  calidad.

## Acceptance Scenarios

### Scenario 1: gate completo en verde

Given un clon limpio con Node 22 y pnpm
When se ejecuta `./init.sh`
Then instala con el lockfile, pasa lint, formato, tipos, tests y build, y sale
con código 0

### Scenario 2: página inicial

Given la app arrancada con `pnpm dev`
When se abre `/`
Then responde 200 y muestra el título «Melé»

### Scenario 3: Node equivocado

Given Node distinto de 22
When se ejecuta `./init.sh`
Then falla con un mensaje que indica la versión requerida

## Repository Research

### Files Inspected

- `init.sh` — ya contiene el gate; hoy sale en modo pre-bootstrap.
- `AGENTS.md` — fija comandos y la sección Code Quality.
- `docs/technical-discovery.md` — stack y baseline de calidad.
- `DESIGN.md` — tokens de color para `globals.css`.

### Existing Patterns To Follow

- Mismo stack y configuración que el proyecto del curso
  (`devexpert-io/ai-expert-project`): ESLint flat config con
  `eslint-config-next`, Vitest con jsdom y Testing Library.

### Current Gaps

- No existe `package.json`, ni configuración de TypeScript, ESLint, Prettier o
  Vitest.

## Technical Approach

Scaffold manual mínimo (sin `create-next-app`, para no arrastrar ficheros que
no usamos). Versiones fijadas: Next 15.5, React 19, TypeScript 5.9, Vitest 3,
ESLint 9, Prettier 3. `packageManager` fija pnpm. Alias `@/*` → `src/*`.
Prettier con ancho 100. `init.sh` ya llama a los scripts; solo hay que
crearlos.

## Expected File Changes

- `package.json`, `pnpm-lock.yaml` — crear; scripts `dev`, `build`, `start`,
  `lint`, `format`, `format:check`, `typecheck`, `test`.
- `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.prettierrc.json`,
  `.prettierignore`, `vitest.config.ts`, `vitest.setup.ts` — crear.
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` — crear.
- `src/app/page.test.tsx` — crear; test de la página inicial.
- `ARCHITECTURE.md` — crear con capas y dirección de dependencias.
- `README.md` — crear con arranque rápido.

## Visual Design Impact

- UI involved: sí, mínima (cabecera provisional).
- Design source: `DESIGN.md` (tokens de color y tipografía).
- New design artifact required: no.

## Durable Documentation Impact

- `ARCHITECTURE.md`: crear — primera definición de capas.
- `CONSTRAINTS.md`: no necesario todavía.
- `AGENTS.md`: no necesario — los comandos ya están descritos.
- `README.md`: crear.

## Implementation Plan

1. Crear `package.json` y configuraciones; instalar dependencias.
2. Crear layout, página y estilos base con los tokens de `DESIGN.md`.
3. Añadir el test de la página.
4. Ejecutar `./init.sh` y `pnpm dev` para comprobar la página.
5. Documentar en `ARCHITECTURE.md` y `README.md`.

## Implementation Tasks

- [ ] `package.json` con versiones fijadas y `packageManager`.
- [ ] Configuración de TypeScript, Next, ESLint, Prettier y Vitest.
- [ ] Layout, página y `globals.css`.
- [ ] Test de la página.
- [ ] `ARCHITECTURE.md` y `README.md`.

## Verification Plan

- `./init.sh` → código 0.
- `pnpm dev` y `curl -s localhost:3000` → 200 con «Melé».
- Code quality: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`,
  `pnpm test` (todos dentro de `./init.sh`).
- E2E: no aplica todavía (no hay flujo de usuario).

## Evidence To Capture

- Salida resumida de `./init.sh` y de la petición HTTP.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
