# Architecture

Melé es una app Next.js con una sola página y un endpoint. Este documento fija
las capas y en qué dirección pueden depender unas de otras. Se actualiza cada
vez que una feature añade un módulo o mueve una responsabilidad.

## Capas

```text
src/app/            UI (React) y route handlers de Next.js — capa de entrega
src/components/     componentes de UI reutilizables
src/ai/             orquestación de IA: prompts, RAG, herramientas, guardarraíles
src/lib/            dominio del club y utilidades sin dependencias de framework
scripts/            CLIs (indexar, evaluar) que reutilizan src/
agent/              orquestador del proceso de desarrollo (módulo 6); no lo importa la app
```

## Reglas de dependencia

- `src/lib` no importa de `src/ai`, `src/app` ni `src/components`.
- `src/ai` puede importar de `src/lib`, nunca de `src/app` ni
  `src/components`.
- `src/app` y `scripts/` son los únicos puntos de entrada: componen `src/ai`
  y `src/lib`.
- `agent/` no depende de `src/` ni `src/` de `agent/`: es herramienta de
  desarrollo, no producto.
- Nada fuera de `src/ai/provider` conoce el SDK de modelos. El resto recibe
  un cliente por parámetro, lo que permite usar el cliente falso en tests.

## Módulos

| Módulo                     | Responsabilidad                                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/club/`            | Schema zod de los datos del club y `loadClubData()` con integridad referencial                                                                                                       |
| `src/lib/knowledge.ts`     | Lectura de `knowledge/*.md` como documentos con `slug` y `title`                                                                                                                     |
| `src/lib/club/queries.ts`  | Consultas de solo lectura: próximo partido, entrenamientos y cuotas, con reloj inyectado                                                                                             |
| `src/ai/provider/`         | Configuración por entorno, `ModelClient` (`chat`, `embed`) sobre cualquier API compatible con OpenAI y `AiError` con `kind` estable                                                  |
| `src/ai/testing/`          | Cliente de modelos falso para tests: respuestas guionizadas y embeddings deterministas                                                                                               |
| `src/lib/chat-contract.ts` | Contrato zod de `POST /api/chat` compartido por UI y servidor; límites de mensaje e historial                                                                                        |
| `src/components/chat/`     | Pantalla de chat: reducer de estados, cliente HTTP validado y componentes                                                                                                            |
| `src/ai/rag/`              | Recuperador con recarga del índice al cambiar el fichero; troceado por secciones, embeddings (con prefijos de tarea si el modelo los usa), índice JSON incremental y búsqueda coseno |
| `src/ai/prompts/`          | Prompts versionados (`SYSTEM_PROMPT_VERSION`) con test de snapshot                                                                                                                   |
| `src/ai/answer.ts`         | Orquestador `answerQuestion`: recupera fragmentos, llama al modelo con salida estructurada y filtra fuentes; independiente de HTTP                                                   |
| `src/ai/model-output.ts`   | Schema zod y JSON Schema de la salida del modelo (`answer`, `sources`, `confidence`)                                                                                                 |
| `src/ai/tools/`            | Herramientas del club (definiciones JSON Schema, validación zod de argumentos, ejecución que nunca lanza, máximo 3)                                                                  |
| `src/ai/guardrails.ts`     | Filtro de inyección de entrada, saneado del historial y detección de fugas del prompt en la salida                                                                                   |
| `src/ai/runtime.ts`        | Dependencias reales de `answerQuestion`, compartidas por la ruta y las evals                                                                                                         |
| `src/ai/evals/`            | Juego de referencia (schema), puntuación determinista, resumen y informe Markdown                                                                                                    |
| `src/app/api/chat/`        | `createChatHandler` (validación, mapa de errores a HTTP, log JSON) y la ruta `POST`                                                                                                  |

## Flujo de una pregunta

```text
POST /api/chat ─► validar contrato
                 ─► guardarraíl de entrada (inyección → rechazo sin llamar al modelo; historial saneado)
                 ├─► recuperar 4 fragmentos (bge-m3)          ┐ en paralelo
                 └─► decidir herramientas (qwen2.5:3b, tools) ┘
                 ─► ejecutar herramientas sobre data/club.json
                 ─► respuesta (qwen2.5:3b, JSON Schema) con <documentos> y <datos_del_club>
                 ─► validar con zod, filtrar fuentes, calcular confianza
                 ─► guardarraíl de salida (fuga del prompt → rechazo)
```

Herramientas y JSON Schema van en llamadas distintas: con ambos en la misma
llamada, `qwen2.5:3b` deja de llamar herramientas (medido en `club-tools`).

## Superficies en tiempo de ejecución

| Superficie          | Dónde                           | Notas                                                                             |
| ------------------- | ------------------------------- | --------------------------------------------------------------------------------- |
| Página de chat      | `src/app/page.tsx`              | Renderizado en cliente para el chat                                               |
| API de chat         | `src/app/api/chat/route.ts`     | Node runtime, sin estado                                                          |
| Indexador           | `scripts/rag-index.ts`          | Escribe `.cache/rag-index.json`                                                   |
| Diagnóstico         | `scripts/ai-check.ts`           | Comprueba que los modelos responden                                               |
| Comparar embeddings | `scripts/compare-embeddings.ts` | Mide acierto@4 y MRR con `evals/retrieval.jsonl`                                  |
| Evals               | `scripts/eval.ts`               | 20 casos con fecha fija; escribe `evals/reports/`; sale con 1 por debajo del 80 % |
