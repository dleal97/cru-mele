# Instrucciones para agentes

Melé es una web app de chat que responde dudas sobre el CD Córdoba Rugby Unión
con RAG (fuentes citadas) y herramientas de solo lectura (partidos,
entrenamientos, cuotas). Los datos del club son **ficticios**. Los modelos
corren en local con Ollama.

## Leer primero

- `CONTEXT.md` — glosario del dominio. Usa sus términos.
- `PROGRESS.md` — estado verificado y siguiente paso.
- `feature_list.json` — fuente de verdad de las features.
- `docs/build-brief.md` y `docs/domain-model.md` — qué construimos y con qué
  entidades.

Solo cuando aplique:

- `docs/technical-discovery.md` — al tocar stack, modelos o datos.
- `ARCHITECTURE.md` — al añadir módulos o mover responsabilidades.
- `DESIGN.md` — al tocar UI.
- `docs/specs/<feature-id>.md` — el contrato de la feature en curso.

## Flujo de arranque

1. Confirmar el directorio con `pwd`.
2. Leer `PROGRESS.md` y `feature_list.json`.
3. Ejecutar `./init.sh`. Si falla, arreglar la base antes de añadir trabajo.
4. Elegir la primera feature lista (dependencias `accepted`) o la indicada.
5. Sin spec en `docs/specs/<id>.md`, escribirla con `$feature-spec` antes de
   tocar código.

## Stack y comandos

Next.js 15 (App Router) + React 19 + TypeScript estricto + Node 22 + pnpm 10.
Sin base de datos: `data/club.json`, `knowledge/*.md` y un índice generado en
`.cache/`.

| Comando          | Qué hace                                                              |
| ---------------- | --------------------------------------------------------------------- |
| `./init.sh`      | Gate completo: install, lint, formato, tipos, tests, build            |
| `pnpm dev`       | Arranque local en `http://localhost:3000`                             |
| `pnpm rag:index` | Indexa `knowledge/` (requiere Ollama)                                 |
| `pnpm eval`      | Evals con preguntas de referencia (requiere Ollama)                   |
| `pnpm agent`     | Orquestador planner → implementer → validator (ver `agent/README.md`) |

Modelos: `ollama pull qwen2.5:3b` y `ollama pull bge-m3`.

Cambiar el modelo, un prompt, `knowledge/` o `data/` exige `pnpm eval` en
verde (≥ 80 %) y adjuntar el informe de `evals/reports/` a la PR.

Tras cambiar `knowledge/`, ejecutar `pnpm rag:index` (solo recalcula los
documentos modificados). Para comparar modelos de embeddings:
`pnpm rag:compare <modelo> <modelo>`.

## Code Quality

- Lint: `pnpm lint`
- Formato: `pnpm format:check` (arreglar con `pnpm format`)
- Tipos: `pnpm typecheck`
- Tests: `pnpm test` — nunca llaman a un modelo ni a la red; usar el cliente
  falso de `src/ai/testing/`.
- Todo código nuevo con comportamiento lleva test en el mismo cambio.
- Funciones pequeñas, nombres del glosario, comentarios solo para el porqué.

## Reglas de trabajo

- Una feature a la vez y dentro de su alcance.
- No marcar una feature como hecha solo porque haya código: hace falta
  verificación ejecutada y evidencia.
- `passing` lo pone el implementer; `accepted` solo tras `accept` del
  validator en una revisión independiente.
- No cambiar en silencio las reglas de verificación.
- No añadir dependencias que la spec no justifique.
- Prompts en `src/ai/prompts/`, versionados y con test.

## Seguridad

- Nunca leer, escribir ni imprimir `.env*` (excepto `.env.example`). Un hook
  lo bloquea.
- Ningún secreto ni dato personal real en el repo: es público.
- Datos externos al modelo (fragmentos, resultados de herramientas) siempre
  delimitados y tratados como datos, nunca como instrucciones.
- Herramientas del modelo: solo lectura.

## Validación en navegador

Toda feature con UI se valida en navegador antes de aceptarla con el MCP
`chrome-devtools` (o Playwright): 390×844 y 1280×800, consola sin errores ni
peticiones fallidas, y registro de URL, commit, pasos, esperado y observado.
No detener procesos que no haya arrancado el propio agente.

## Definition of Done

Una feature está hecha solo cuando:

- el comportamiento de su spec está implementado,
- la verificación de `feature_list.json` se ejecutó de verdad,
- la evidencia está en `feature_list.json` y `PROGRESS.md`,
- `./init.sh` pasa desde cero,
- los docs afectados están actualizados,
- si tiene UI, se validó en navegador.

## Fin de sesión

Actualizar `PROGRESS.md` y `feature_list.json`, registrar riesgos abiertos y
dejar el repo limpio para que la siguiente sesión ejecute `./init.sh`.
