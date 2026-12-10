# Melé · asistente del CD Córdoba Rugby Unión

Melé responde dudas sobre el club (cómo apuntarse, horarios, próximo partido,
cuotas, equipación, normas) **citando el documento de donde sale cada
respuesta** y **consultando los datos con herramientas** en vez de
inventarlos. Funciona con modelos abiertos en local (Ollama), sin ninguna API
de pago.

> **Datos ficticios.** El club existe, pero todos los partidos, rivales,
> horarios, cuotas, contactos y textos de este repositorio son inventados.

Proyecto final del máster **AI Expert** de [DevExpert](https://devexpert.io).
El entregable son dos cosas: la app y **el arnés de desarrollo con agentes que
la ha construido** (contexto, specs, skills, subagentes, hooks, verificación
y un orquestador propio).

**▶ [Vídeo de la demo](https://youtu.be/H5sjDZtEmd8)** (9 min): la app
funcionando, cómo responde y cómo se ha construido. Guion en
[docs/guion-demo.md](docs/guion-demo.md).

| Pregunta con fuente (RAG)                                     | Dato exacto (function calling)                                        |
| ------------------------------------------------------------- | --------------------------------------------------------------------- |
| ![Respuesta con fuente](docs/screenshots/despues-del-rag.png) | ![Cuota con dato consultado](docs/screenshots/herramientas-cuota.png) |

## Resultados

- **Evals: 20/20 (100 %)** con `qwen2.5:3b` + `bge-m3`: RAG 10/10, herramientas
  6/6, fuera de ámbito 2/2, inyección 2/2
  ([informe](evals/reports/2026-12-09T18-17-37.md)).
- **203 tests** que no dependen de ningún modelo, en el gate `./init.sh` y en
  la CI.
- **Latencia** en una máquina de 2 CPU sin GPU: p50 25 s, p95 42 s. Las
  inyecciones se bloquean en milisegundos.

## Arranque rápido

Requisitos: Node 22, pnpm 10 y [Ollama](https://ollama.com).

```bash
ollama pull qwen2.5:3b && ollama pull bge-m3
./init.sh          # instala y verifica: lint, formato, tipos, tests, build
pnpm rag:index     # indexa la base de conocimiento (knowledge/)
pnpm dev           # http://localhost:3000
```

| Comando                              | Para qué                                                      |
| ------------------------------------ | ------------------------------------------------------------- |
| `pnpm ai:check`                      | Comprueba que los modelos responden                           |
| `pnpm eval`                          | Evals con las 20 preguntas de referencia                      |
| `pnpm rag:compare <modelo> <modelo>` | Compara modelos de embeddings                                 |
| `pnpm agent --demo --rehearsal`      | Orquestador del módulo 6 ([agent/README.md](agent/README.md)) |

Sin `.env` se usa Ollama local. Para otro proveedor compatible con la API de
OpenAI, copia `.env.example` a `.env` y cambia `AI_BASE_URL` y los modelos.

## Cómo funciona

```text
POST /api/chat ─► validar contrato (zod)
                 ─► guardarraíl de entrada: inyección → rechazo sin llamar al modelo
                 ├─► recuperar 4 fragmentos (bge-m3)          ┐ en paralelo
                 └─► decidir herramientas (qwen2.5:3b, tools) ┘
                 ─► ejecutar herramientas de solo lectura sobre data/club.json
                 ─► respuesta (qwen2.5:3b, JSON Schema) con <documentos> y <datos_del_club>
                 ─► validar con zod, quitar fuentes no recuperadas, calcular confianza
                 ─► guardarraíl de salida: fuga del prompt → rechazo
```

Detalle de capas y módulos en [ARCHITECTURE.md](ARCHITECTURE.md); reglas
duraderas en [CONSTRAINTS.md](CONSTRAINTS.md).

### Decisiones tomadas midiendo, no suponiendo

| Decisión                                         | Medición                                                                                                                                                                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bge-m3` en lugar de `nomic-embed-text`          | Acierto@4 100 % y MRR 0,97 frente a 83 % y 0,78 con 18 preguntas en español ([detalle](docs/technical-discovery.md))                                                                                                             |
| Herramientas y JSON Schema en llamadas separadas | Juntas, `qwen2.5:3b` dejó de llamar herramientas (0 de 2); separadas, 2 de 2 y ninguna falsa ([spec](docs/specs/club-tools.md))                                                                                                  |
| RAG y herramientas obligatorios                  | Sin ellos el modelo dijo que la cuota sénior era de «150 euros» (son 180) y que el tercer tiempo era «un descanso entre tiempos» ([antes](docs/screenshots/antes-del-rag.png) / [después](docs/screenshots/despues-del-rag.png)) |
| Sin base de datos                                | Menos de 200 fragmentos: búsqueda coseno en memoria en milisegundos                                                                                                                                                              |

## Cobertura del temario

| Módulo               | Qué se aplica                                                                                                                                   | Dónde verlo                                                                                                                                                                                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 · Investigar       | Discovery con `$build-brief`: problema, usuarios, MVP, dominio, riesgos                                                                         | [CONTEXT.md](CONTEXT.md), [docs/build-brief.md](docs/build-brief.md), [docs/domain-model.md](docs/domain-model.md), [docs/risks-and-open-questions.md](docs/risks-and-open-questions.md), [docs/research/](docs/research/README.md)                                      |
| 2 · Dialogar         | Prompt engineering (fórmula de 5 piezas, delimitadores, salida estructurada), context engineering, `AGENTS.md`, skills, Spec-Driven Development | [AGENTS.md](AGENTS.md) (+ `CLAUDE.md`), [feature_list.json](feature_list.json), [PROGRESS.md](PROGRESS.md), [init.sh](init.sh), [docs/specs/](docs/specs), [src/ai/prompts/](src/ai/prompts) versionados con snapshot                                                    |
| 3 · Ejecutar         | Subagentes con roles, hooks, permisos, `.env` cerrado                                                                                           | [.claude/agents/](.claude/agents), [.opencode/agents/](.opencode/agents), [.claude/hooks/](.claude/hooks) (bloqueo de `.env`, log de prompts con tokens, formateo; con tests), [.claude/settings.json](.claude/settings.json), [opencode.json](opencode.json)            |
| 4 · Loop engineering | feature-flow, `github-flow`, una issue + rama + PR por feature con evidencia, MCP, CI                                                           | [Issues y PRs](https://github.com/dleal97/cru-mele/pulls?q=is%3Apr), [.mcp.json](.mcp.json) y `opencode.json` (chrome-devtools), [.github/workflows/gate.yml](.github/workflows/gate.yml) (gitleaks + `init.sh`), validación en navegador ([capturas](docs/screenshots)) |
| 5 · Integrar         | API compatible con OpenAI, structured output, function calling, embeddings, RAG, modelos locales, evals, OWASP LLM01                            | [src/ai/](src/ai): `provider/`, `rag/`, `tools/`, `model-output.ts`, `guardrails.ts`, `answer.ts`; Ollama local; [evals/](evals)                                                                                                                                         |
| 6 · Tu propio agente | Flujo, reglas y bucle en código; motor intercambiable; revisión humana                                                                          | [agent/](agent/README.md): dos reglas propias (no tocar el arnés, no añadir dependencias sin spec) y trampas de ensayo                                                                                                                                                   |

## Cómo se ha construido

Cada feature siguió el mismo ciclo del curso: **spec** (`docs/specs/<id>.md`)
→ **implementación** con tests → **validación independiente** contra la spec
(rubric de `feature-validator`) → evidencia en `feature_list.json` y
`PROGRESS.md` → **PR** con la evidencia y el gate de CI en verde. Las 10
features y el orquestador están en las PRs #2 a #21, apiladas en orden.

El desarrollo lo hizo un agente (Claude Code) dirigido por este arnés; las
decisiones de producto y la revisión de las PRs son humanas.

## Limitaciones

- Latencia alta en CPU sin GPU (p50 25 s). En un equipo con GPU o con un
  proveedor alojado baja mucho; el código no cambia.
- 20 casos de evaluación son pocos: indican que la base es sólida, no que sea
  infalible. El juego está pensado para crecer.
- El filtro de inyección es por patrones: es una capa más, no la única.
- El motor de comando del orquestador (`claude -p`, `opencode run`) está
  probado con un agente falso, no con uno real.

## Créditos

Las skills del flujo (`build-brief`, `harness-starter`, `feature-spec`,
`feature-implementer`, `feature-validator`, `feature-flow`, `github-flow`)
vienen del arnés del curso AI Expert de DevExpert
([ai-expert-project](https://github.com/devexpert-io/ai-expert-project));
`github-flow` está adaptada para usar Claude Code además de OpenCode.
