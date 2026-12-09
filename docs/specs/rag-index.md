# Feature Implementation Spec: Indexación de la base de conocimiento

## Source Feature

- `id`: `rag-index`
- `area`: `ai`
- `depends_on`: `knowledge-seed`, `ai-provider-config` (aceptadas)
- `status`: `not_started` al planificar
- `source`: `feature_list.json`

## Goal

Preparar la fase offline del RAG: trocear cada documento de `knowledge/` por
secciones `##`, generar un embedding por fragmento con el `ModelClient` y
guardar un índice JSON en `.cache/rag-index.json`. Ofrecer además la búsqueda
por similitud coseno que usará `rag-answers-cited`. Reindexar debe ser barato:
los documentos que no han cambiado reutilizan sus embeddings.

## Non-Goals

- Usar la búsqueda para responder (llega en `rag-answers-cited`).
- Base de datos vectorial o búsqueda híbrida con palabras clave.

## Job Story

Cuando alguien cambia un documento del club,
quiero reindexar con un comando y que solo se recalcule lo que cambió,
para mantener el asistente al día sin esperar ni gastar de más.

## Users And Permissions

- Mantenedor del contenido: ejecuta `pnpm rag:index`.

## Acceptance Scenarios

### Scenario 1: troceado por secciones

Given un documento con título y tres secciones `##`
When se trocea
Then salen tres fragmentos con ids `<slug>#0..2`, cada uno con el título del documento y de su sección, y sin la línea de aviso de datos ficticios

### Scenario 2: secciones largas

Given una sección de más de 900 palabras
When se trocea
Then se divide en ventanas de como máximo 900 palabras con 150 de solape

### Scenario 3: búsqueda

Given un índice y el vector de una pregunta
When se busca con `k = 4`
Then devuelve como máximo 4 fragmentos ordenados por similitud coseno descendente

### Scenario 4: reindexado incremental

Given un índice previo y un único documento modificado
When se reindexa
Then solo se piden embeddings para los fragmentos de ese documento

### Scenario 5: índice de otro modelo

Given un índice creado con otro modelo de embeddings
When se reindexa
Then se recalcula todo

### Scenario 6: comando real

Given Ollama con el modelo de embeddings configurado
When se ejecuta `pnpm rag:index` dos veces
Then la primera indexa todos los documentos y la segunda informa de que no hay cambios

## Repository Research

### Files Inspected

- `src/lib/knowledge.ts` — `loadKnowledgeDocuments()` y `FICTIONAL_NOTICE`.
- `src/ai/provider` — `ModelClient.embed`.
- `src/ai/testing/fake-client.ts` — embeddings deterministas para tests.

### Existing Patterns To Follow

- Funciones puras con dependencias por parámetro; schemas zod para lo que se lee de disco.

### Current Gaps

- No hay módulo RAG ni carpeta `.cache/` (ya ignorada por git).

## Technical Approach

- `src/ai/rag/chunk.ts`: `chunkDocument(doc, { maxWords, overlapWords })`.
- `src/ai/rag/index-file.ts`: tipo `RagIndex` validado con zod
  (`embeddingModel`, `documents[{slug, hash}]`, `chunks[]`), `readRagIndex`
  y `writeRagIndex`.
- `src/ai/rag/build-index.ts`: `buildRagIndex(docs, client, model, previous?)`
  con hash SHA-256 del contenido y reutilización por documento.
- `src/ai/rag/search.ts`: `cosineSimilarity` y `searchRagIndex`.
- Prefijos de tarea de `nomic-embed-text` (`search_document:` /
  `search_query:`) solo cuando el modelo es de la familia nomic.
- `scripts/rag-index.ts` y script `rag:index`.

### Decisión tomada durante la implementación

El sondeo de búsqueda con `nomic-embed-text` falló en preguntas en español.
Se añade `evals/retrieval.jsonl` (18 preguntas etiquetadas) y
`scripts/compare-embeddings.ts`, y se cambia el modelo por defecto a `bge-m3`
(acierto@4 100 %, MRR 0,97 frente a 83 % y 0,78). Ver
`docs/technical-discovery.md`.

## Expected File Changes

- `src/ai/rag/*.ts` (+ tests) — crear.
- `scripts/rag-index.ts`, `package.json` — crear / script.
- `ARCHITECTURE.md`, `AGENTS.md` (nota de reindexado) — actualizar.

## Visual Design Impact

- UI involved: no.

## Durable Documentation Impact

- `ARCHITECTURE.md`: actualizar — módulo `src/ai/rag`.
- `AGENTS.md`: actualizar — «tras cambiar `knowledge/`, ejecutar `pnpm rag:index`».
- `CONSTRAINTS.md`: no necesario.

## Implementation Plan

1. Troceado con tests.
2. Búsqueda con tests.
3. Índice: formato, construcción incremental, lectura y escritura con tests.
4. CLI y ejecución real.

## Implementation Tasks

- [ ] `chunkDocument` y tests (escenarios 1 y 2).
- [ ] `cosineSimilarity`, `searchRagIndex` y tests (escenario 3).
- [ ] `buildRagIndex`, `readRagIndex`, `writeRagIndex` y tests (escenarios 4 y 5).
- [ ] `pnpm rag:index` (escenario 6).

## Verification Plan

- `pnpm test` y `./init.sh` → 0.
- `pnpm rag:index` dos veces contra Ollama local.
- Búsqueda de prueba con el índice real: «¿qué tengo que llevar al entrenamiento?» → `equipacion` entre los primeros resultados.

## Evidence To Capture

- Tests, salida de las dos ejecuciones y del sondeo de búsqueda.

## Validator Checklist

- [ ] Implementation stays within this feature's scope.
- [ ] Acceptance scenarios pass.
- [ ] Verification evidence is present.
- [ ] `feature_list.json` and `PROGRESS.md` were updated correctly.
- [ ] Code quality commands defined in `AGENTS.md` ran and passed.
- [ ] No unrelated product behavior or extra feature work was added.
