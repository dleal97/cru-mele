#!/usr/bin/env bash
# Ruta estándar de arranque y verificación de Melé.
# Ejecuta el gate completo sin arrancar servidores. Lo usan los agentes al
# empezar cada sesión, el validator y la CI.
set -euo pipefail

cd "$(dirname "$0")"
echo "==> Repositorio: $(pwd)"

echo "==> Tests de los hooks del agente"
node --test .claude/hooks/*.test.mjs > /dev/null
echo "    OK"

if [ ! -f package.json ]; then
  echo "==> Sin app todavía: la feature bootstrap-stack está pendiente."
  echo "    Comandos previstos: pnpm install, lint, format:check, typecheck, test, build."
  exit 0
fi

echo "==> Comprobando requisitos"
command -v pnpm >/dev/null 2>&1 || { echo "Error: pnpm no encontrado (corepack enable)."; exit 1; }
node_major="$(node --version | sed 's/^v\([0-9]*\).*/\1/')"
if [ "$node_major" != "22" ]; then
  echo "Error: se requiere Node 22 (ver .nvmrc). Versión activa: $(node --version)."
  exit 1
fi
echo "    node $(node --version) / pnpm $(pnpm --version)"

echo "==> Instalando dependencias"
if [ -f pnpm-lock.yaml ]; then
  pnpm install --frozen-lockfile
else
  pnpm install
fi

echo "==> Lint";      pnpm lint
echo "==> Formato";   pnpm format:check
echo "==> Tipos";     pnpm typecheck
echo "==> Tests";     pnpm test
echo "==> Build";     pnpm build

echo ""
echo "Verificación base OK."
echo "Para arrancar en local: pnpm dev (requiere Ollama para responder)."
