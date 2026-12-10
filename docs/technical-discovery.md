# Technical Discovery

## Product Surface

Una única web app: página de chat (`/`) y un endpoint `POST /api/chat`. Dos
scripts de línea de comandos: `pnpm rag:index` (indexar la base de
conocimiento) y `pnpm eval` (evaluar con preguntas de referencia).

## Candidate Stack

| Pieza                | Decisión                                                 | Motivo                                                              |
| -------------------- | -------------------------------------------------------- | ------------------------------------------------------------------- |
| Framework            | Next.js 15 (App Router) + React 19 + TypeScript estricto | UI y API en un repo; mismo stack que el proyecto del curso          |
| Runtime              | Node 22, pnpm 10                                         | Fijados en `.nvmrc` y `packageManager`                              |
| Validación           | zod                                                      | Un schema para datos del club, salida del modelo y API              |
| Cliente de modelos   | SDK `openai` con `baseURL` configurable                  | Ollama, LM Studio y la mayoría de APIs exponen el formato de OpenAI |
| Modelo de chat       | `qwen2.5:3b` en Ollama                                   | Gratis, local, admite function calling, ~2 GB                       |
| Modelo de embeddings | `bge-m3` en Ollama                                       | Gratis, local, multilingüe; el mejor en la medición de abajo        |
| Tests                | Vitest + Testing Library                                 | Unitarios, de componentes y del route handler                       |

## Data and Storage

Sin base de datos. Decisión consciente para un MVP de solo lectura:

- `data/club.json`: equipos, entrenamientos, partidos y cuotas. Se valida con
  zod al cargarlo; un JSON inválido rompe los tests, no la app en producción.
- `knowledge/*.md`: base de conocimiento versionada.
- `.cache/rag-index.json`: índice generado (fragmentos + embeddings + hash de
  cada documento). No se versiona; se regenera con `pnpm rag:index`.

Con menos de 200 fragmentos, la búsqueda por similitud coseno en memoria
tarda milisegundos: una base vectorial sería complejidad sin beneficio.

## Decisión: modelo de embeddings

Medido con `scripts/compare-embeddings.ts` sobre las 18 preguntas etiquetadas
de `evals/retrieval.jsonl` (documento esperado entre los 4 primeros
fragmentos):

| Modelo                    | Acierto@4 | MRR  |
| ------------------------- | --------- | ---- |
| `nomic-embed-text`        | 83 %      | 0,78 |
| `paraphrase-multilingual` | 100 %     | 0,85 |
| `bge-m3`                  | 100 %     | 0,97 |

`nomic-embed-text` está entrenado sobre todo en inglés y falla en preguntas
como «¿Cómo me apunto si nunca he jugado?». Se elige `bge-m3`.

## Integrations

### Modelos (Ollama o compatible)

Variables de entorno (ver `.env.example`):

- `AI_BASE_URL` (por defecto `http://localhost:11434/v1`)
- `AI_API_KEY` (Ollama ignora el valor; otras APIs lo exigen)
- `AI_CHAT_MODEL` (por defecto `qwen2.5:3b`)
- `AI_EMBEDDING_MODEL` (por defecto `bge-m3`)

Si el servidor de modelos no responde, la API devuelve un error tipado y la UI
muestra un aviso claro.

## Authentication and Authorization

No hay usuarios. El endpoint es público y de solo lectura. Límite de tamaño
de mensaje e historial para acotar coste y abuso.

## Deployment and Operations

Solo local. `pnpm dev` para desarrollo y `pnpm build && pnpm start` para una
ejecución de producción en local.

## Testing and Verification

Code quality baseline:

- Lint: `pnpm lint` (ESLint 9 + `eslint-config-next`)
- Formato: `pnpm format:check` (Prettier)
- Tipos: `pnpm typecheck` (`tsc --noEmit`)
- Tests: `pnpm test` (Vitest; nunca llaman a un modelo real)
- Build: `pnpm build`
- Evals: `pnpm eval` (requiere modelo; fuera de la CI)

## Observability

Cada petición a `/api/chat` registra en consola una línea JSON con duración,
número de fragmentos recuperados, herramientas llamadas y resultado de la
validación. Nunca registra el texto completo del usuario.

## Constraints

- Ningún secreto en el repositorio (es público).
- Ningún dato personal real en `knowledge/` ni en `data/`.
- Los tests no pueden depender de red ni de modelos.
