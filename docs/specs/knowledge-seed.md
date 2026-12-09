# Feature Implementation Spec: Base de conocimiento y datos ficticios del club

## Source Feature

- `id`: `knowledge-seed`
- `area`: `data`
- `depends_on`: `bootstrap-stack` (aceptada)
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Crear el contenido del que vive Melé: documentos Markdown en `knowledge/`
(texto que el RAG citará) y un `data/club.json` con equipos, entrenamientos,
partidos de la temporada 2026/27 y cuotas (datos que consultarán las
herramientas). Todo es inventado, coherente entre sí y validado con zod en un
módulo de dominio sin dependencias de framework.

## Non-Goals

- Funciones de consulta (`get_next_match`, etc.): llegan en `club-tools`.
- Troceado, embeddings o índice: llegan en `rag-index`.
- Datos reales del club o de personas.

## Job Story

Cuando Melé tenga que responder,
quiero contenido del club fiable y validado,
para que las respuestas salgan de una fuente comprobable y no del modelo.

## Users And Permissions

- Mantenedor del contenido: edita `knowledge/` y `data/club.json`; los tests le
  avisan si rompe el formato.

## Acceptance Scenarios

### Scenario 1: datos válidos

Given `data/club.json`
When se carga con `loadClubData()`
Then valida contra el schema y devuelve equipos, entrenamientos, partidos y cuotas tipados

### Scenario 2: integridad referencial

Given los datos cargados
When se revisan entrenamientos y partidos
Then todos apuntan a un `teamId` existente y no hay ids de partido duplicados

### Scenario 3: datos inválidos

Given un JSON con un partido sin fecha o con un equipo inexistente
When se valida
Then se lanza un error que nombra el campo o la referencia rota

### Scenario 4: base de conocimiento

Given `knowledge/`
When se listan los documentos
Then hay al menos 8, cada uno con un título `#` y el aviso de datos ficticios, y ninguno contiene teléfonos, DNI o emails que no sean de `example.org`

## Repository Research

### Files Inspected

- `CONTEXT.md` — ids de equipo y categorías de cuota.
- `docs/domain-model.md` — campos de cada entidad.
- `ARCHITECTURE.md` — el dominio va en `src/lib` sin dependencias de framework.

### Existing Patterns To Follow

- Tests junto al código (`*.test.ts`), Vitest con `globals`.

### Current Gaps

- No hay `zod`; se añade porque la spec técnica lo fija como validador único.

## Technical Approach

`src/lib/club/schema.ts` define los schemas zod y los tipos inferidos.
`src/lib/club/data.ts` expone `parseClubData(raw)` (pura, valida schema e
integridad referencial) y `loadClubData()` (lee `data/club.json` con import
JSON estático y lo pasa por `parseClubData`, con caché en memoria). Las fechas
de partido son ISO 8601 con zona `+01:00`/`+02:00`. Los documentos de
`knowledge/` empiezan por `# Título` y la línea de aviso
`> Información ficticia para el proyecto Melé.`

## Expected File Changes

- `data/club.json` — crear.
- `knowledge/*.md` — crear (9 documentos).
- `src/lib/club/schema.ts`, `src/lib/club/data.ts` — crear.
- `src/lib/club/data.test.ts`, `src/lib/knowledge.test.ts` — crear.
- `package.json` — añadir `zod`.
- `ARCHITECTURE.md` — añadir el módulo `src/lib/club`.

## Visual Design Impact

- UI involved: no.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — nuevo módulo de dominio.
- `CONSTRAINTS.md`: crear — «ningún dato personal real en `knowledge/` ni `data/`».
- `AGENTS.md`: no necesario.

## Implementation Plan

1. Schemas zod y `parseClubData` con integridad referencial, con tests.
2. `data/club.json` coherente con `CONTEXT.md`.
3. Documentos de `knowledge/` y test de contenido.
4. Documentación durable.

## Implementation Tasks

- [ ] Schemas y tipos.
- [ ] `parseClubData` y `loadClubData` con tests (válido, inválido, referencias rotas).
- [ ] `data/club.json`.
- [ ] 9 documentos en `knowledge/`.
- [ ] Test de la base de conocimiento (títulos, aviso, sin datos personales).
- [ ] `ARCHITECTURE.md` y `CONSTRAINTS.md`.

## Verification Plan

- `pnpm test` con los tests nuevos en verde.
- `./init.sh` → 0.
- E2E: no aplica (sin flujo de usuario).

## Evidence To Capture

- Número de tests, documentos, equipos, partidos y cuotas.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
