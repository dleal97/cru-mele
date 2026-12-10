# Risks and Open Questions

## Blocking Next Phase

Ninguno. El dominio, el alcance y el proveedor de modelos están decididos.

## Implementation-Time Questions

- ¿Qué `top-k` y tamaño de fragmento dan mejores resultados con documentos
  cortos? Punto de partida: fragmentos por encabezado, máximo 900 palabras con
  150 de solape, `top-k = 4`. Se ajusta con las evals.
- ¿`qwen2.5:3b` elige bien entre tres herramientas en español? Primera prueba
  real: 4 de 4 (incluido «¿Cuándo juegan las chicas?» → sénior femenino). Las
  evals lo medirán con más casos; si baja del umbral, probar `qwen2.5:7b`.
- ¿Cuánto tarda una respuesta en CPU? Primera medición (2 CPU, sin GPU): 14–31 s con RAG de 4 fragmentos; 18–44 s con la llamada de herramientas. Medir en `evals` y documentarlo.

## Later / Not MVP

- Sustituir el contenido ficticio por el real del club.
- Ingesta automática desde Google Drive.
- Historial persistente de conversaciones y analítica de preguntas.
- Despliegue con un proveedor de inferencia alojado.

## Assumptions

- Quien ejecuta el proyecto tiene Ollama o un servidor compatible con la API
  de OpenAI disponible en local.
- Los tests automáticos no dependen de ningún modelo: usan un cliente falso.
- La CI de GitHub no tiene modelo; las evals se ejecutan en local.

## Risks

| Riesgo                                 | Impacto                                       | Mitigación                                                                                                                                                                                                                                                            |
| -------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modelo pequeño en CPU                  | Respuestas lentas y tool calling menos fiable | Prompts cortos con ejemplos, validación con schema, evals con umbral                                                                                                                                                                                                  |
| Alucinación de fuentes o datos         | Respuestas falsas con apariencia de verdad    | Solo se muestran fuentes recuperadas; datos solo vía herramientas                                                                                                                                                                                                     |
| Inyección de instrucciones             | El asistente sale de su papel                 | Filtro de entrada (bloquea sin llamar al modelo), historial saneado, datos entre etiquetas, salida estructurada, detección de fugas del prompt, herramientas de solo lectura. Riesgo residual: inyecciones no cubiertas por los patrones; las mitigan las demás capas |
| Secretos en un repo público            | Fuga de claves                                | `.env` ignorado, hook que bloquea `.env*`, gitleaks en CI                                                                                                                                                                                                             |
| Datos ficticios confundidos con reales | Información errónea sobre el club             | Aviso en README, `CONTEXT.md` y la propia interfaz                                                                                                                                                                                                                    |

## Research Tasks

- Ver `docs/research/README.md`.
