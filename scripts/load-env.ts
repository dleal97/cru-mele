/**
 * Carga `.env` en los scripts de línea de comandos, como hace Next.js en la
 * app. Sin `.env` no hace nada: se usan los valores por defecto.
 */
try {
  process.loadEnvFile();
} catch {
  // Sin .env: valores por defecto de readAiConfig.
}
