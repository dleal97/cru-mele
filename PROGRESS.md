# Registro de progreso

## Estado verificado actual

- Ruta estándar de arranque y verificación: `./init.sh`
- Arranque local: `pnpm dev` (requiere Ollama con `qwen2.5:3b` y `nomic-embed-text`)
- Siguiente paso: revisión humana y merge de las PRs #2 a #22, en orden.
- Bloqueador actual: ninguno.
- Última verificación: las 10 features `accepted`; `./init.sh` en verde (203 tests); `pnpm eval` 20/20.

## Decisiones de la sesión del 9 de diciembre de 2026

- Proveedor de modelos: Ollama local (sin coste ni claves). Daniel no tiene ya
  acceso a DevExpert Inference y no quiere pagar otra API.
- Contenido del club: ficticio por completo.
- Autonomía: Daniel delega en el agente commits, ramas y PRs para que el
  trabajo avance mientras no está. El merge sigue siendo humano (los permisos
  del repo lo prohíben al agente): cada feature va en su rama y su PR con
  evidencia, y las ramas se apilan sobre la anterior para no esperar al merge.

## Registro de sesión

### Sesión 001 — harness inicial

- Fecha: 2026-12-09
- Objetivo: pasar del discovery a un repo preparado para agentes.
- Completado: skills del flujo, discovery (`CONTEXT.md`, `docs/`), `AGENTS.md`
  (+ `CLAUDE.md`), `init.sh`, `PROGRESS.md`, `feature_list.json`,
  subagentes, hooks, permisos y CI.
- Verificación ejecutada: `feature_list.json` válido; dependencias sin ciclos
  ni referencias rotas; tests de los hooks; `./init.sh` en pre-bootstrap.
- Siguiente mejor paso: `bootstrap-stack`.

### Sesión 002 — `bootstrap-stack`

- Fecha: 2026-12-09
- Objetivo: app Next.js arrancando y `./init.sh` como gate real.
- Completado: `package.json` con versiones fijadas, TypeScript estricto,
  ESLint, Prettier, Vitest, layout y página inicial, `ARCHITECTURE.md`,
  `README.md`. `init.sh` comprueba Node 22 antes que nada.
- Verificación ejecutada: `./init.sh` → 0 (también desde clon limpio);
  `pnpm dev` → HTTP 200 con «Melé»; Node 20 falso → `init.sh` sale con 1 y
  mensaje claro.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `knowledge-seed`.

### Sesión 003 — `knowledge-seed`

- Fecha: 2026-12-09
- Objetivo: contenido ficticio del club y datos validados.
- Completado: 10 documentos en `knowledge/`, `data/club.json`, schema zod con integridad referencial, cargador de documentos, `CONSTRAINTS.md`.
- Verificación ejecutada: `./init.sh` → 0; 33 tests; casos negativos del schema.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `ai-provider-config`.

### Sesión 004 — `ai-provider-config`

- Fecha: 2026-12-09
- Objetivo: frontera única con los modelos, configurable y con errores tipados.
- Completado: `src/ai/provider` (config, `ModelClient`, `AiError`), cliente falso, `pnpm ai:check`, regla ESLint del SDK, entornos de Vitest separados.
- Verificación ejecutada: `./init.sh` → 0; 57 tests; `pnpm ai:check` contra Ollama local en verde.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `chat-ui`.

### Sesión 005 — `chat-ui`

- Fecha: 2026-12-09
- Objetivo: pantalla de chat según `DESIGN.md` con contrato de API compartido.
- Completado: contrato zod de `/api/chat`, cliente HTTP validado, reducer de estados, componentes y estilos, aviso de datos ficticios, capturas.
- Verificación ejecutada: `./init.sh` → 0; 79 tests; validación en navegador a 390×844 y 1280×800 sin errores de consola.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `rag-index`.

### Sesión 006 — `rag-index`

- Fecha: 2026-12-09
- Objetivo: fase offline del RAG y búsqueda.
- Completado: `src/ai/rag` (troceado, embeddings, índice incremental, búsqueda coseno), `pnpm rag:index`, `pnpm rag:compare` y `evals/retrieval.jsonl`; modelo de embeddings cambiado a `bge-m3` tras medir.
- Verificación ejecutada: `./init.sh` → 0; 94 tests; dos ejecuciones reales de `pnpm rag:index`; comparación de 3 modelos de embeddings.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `chat-answer`.

### Sesión 007 — `chat-answer`

- Fecha: 2026-12-09
- Objetivo: conectar la UI con el modelo mediante `POST /api/chat`.
- Completado: prompt versionado con snapshot, orquestador `answerQuestion`, handler HTTP con mapa de errores y log sin texto, ruta real.
- Verificación ejecutada: `./init.sh` → 0; 109 tests; API y navegador contra Ollama; 503 con el modelo inalcanzable. Hallazgo: sin RAG el modelo inventa datos.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `rag-answers-cited`.

### Sesión 008 — `rag-answers-cited`

- Fecha: 2026-12-09
- Objetivo: respuestas basadas en `knowledge/` con fuentes citadas.
- Completado: recuperador con recarga del índice, salida estructurada validada con zod, fragmentos delimitados, filtro de fuentes, prompt 1.1.0, error `not_indexed`.
- Verificación ejecutada: `./init.sh` → 0; 126 tests; 5 preguntas reales por API y una en navegador; el caso del tercer tiempo pasa de mal a bien.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `club-tools`.

### Sesión 009 — `club-tools`

- Fecha: 2026-12-09
- Objetivo: datos exactos del club mediante function calling.
- Completado: consultas de dominio, tres herramientas de solo lectura, orquestador en dos llamadas (decisión de herramientas + respuesta estructurada), prompts 1.0.0 y 1.2.0, `maxTokens`.
- Verificación ejecutada: `./init.sh` → 0; 148 tests; 5 preguntas reales y navegador. La cuota sénior pasa de «150 euros» inventados a 180 € reales.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `guardrails`.

### Sesión 010 — `guardrails`

- Fecha: 2026-12-09
- Objetivo: proteger el asistente frente a inyección de instrucciones.
- Completado: filtro de entrada, saneado del historial, detección de fugas del prompt, log del guardarraíl.
- Verificación ejecutada: `./init.sh` → 0; 177 tests; 3 ataques reales bloqueados en milisegundos y 2 preguntas legítimas respondidas.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: `evals`.

### Sesión 011 — `evals`

- Fecha: 2026-12-09
- Objetivo: medir la calidad de extremo a extremo con un umbral.
- Completado: 20 preguntas de referencia, puntuación determinista, informe Markdown/JSON, dependencias compartidas con la ruta, `pnpm eval`.
- Verificación ejecutada: `./init.sh` → 0; 190 tests; `pnpm eval` real: 20/20 (100 %), p50 25 s, p95 41,6 s.
- Validación: rubric de `feature-validator` → `accept`.
- Siguiente mejor paso: revisión final y entrega.

### Sesión 012 — orquestador propio (módulo 6)

- Fecha: 2026-12-09
- Objetivo: el proceso de desarrollo como código sobre el mismo arnés.
- Completado: `agent/` con flujo en tabla, reglas comprobadas con Git (dos
  propias: no tocar el arnés y no añadir dependencias que la spec no pide),
  bucle con commit del host, motor de ensayo con trampas y motor de comando
  (`claude -p`, `opencode run`); `pnpm agent`.
- Verificación ejecutada: 13 tests en repos Git temporales; demostraciones
  del CLI: flujo completo con commit, trampas `dependency` y `validator`
  paradas por su regla sin commit, y spec rechazada por una persona.
- Limitación: el motor de comando no se ha ejecutado con un agente real en
  esta sesión (sí con un agente de línea de comandos falso en tests).
- Siguiente mejor paso: documentación de entrega.

### Sesión 013 — documentación de entrega

- Fecha: 2026-12-09
- Completado: `README.md` con resultados, arranque, flujo, decisiones
  medidas, cobertura del temario por módulo y limitaciones;
  `docs/guion-demo.md` con el guion de 3 minutos y preguntas probables.
- Verificación ejecutada: `./init.sh` → 0; enlaces del README revisados.
- Siguiente mejor paso: revisar y mergear las PRs en orden; grabar la demo.
