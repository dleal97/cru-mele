# Registro de progreso

## Estado verificado actual

- Ruta estándar de arranque y verificación: `./init.sh`
- Arranque local: `pnpm dev` (requiere Ollama con `qwen2.5:3b` y `nomic-embed-text`)
- Siguiente paso: feature `bootstrap-stack`.
- Bloqueador actual: ninguno.
- Última verificación: harness inicial; `./init.sh` sale con código 0 en modo pre-bootstrap.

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
