/**
 * Comprueba que el servidor de modelos responde con la configuración actual.
 *   pnpm ai:check
 */
import "./load-env";
import { AiError, createModelClient, describeAiConfig, readAiConfig } from "../src/ai/provider";

async function main() {
  const config = readAiConfig();
  console.log("Configuración:", describeAiConfig(config));

  const client = createModelClient(config);
  const started = Date.now();
  const reply = await client.chat({
    messages: [{ role: "user", content: "Responde solo con la palabra: listo" }],
    temperature: 0,
  });
  console.log(`Chat (${Date.now() - started} ms):`, reply.content?.trim());

  const [vector] = await client.embed(["prueba de embeddings"]);
  console.log("Embeddings: dimensión", vector?.length);
  console.log("OK: el modelo de chat y el de embeddings responden.");
}

main().catch((error: unknown) => {
  console.error(error instanceof AiError ? `Error (${error.kind}): ${error.message}` : error);
  process.exit(1);
});
