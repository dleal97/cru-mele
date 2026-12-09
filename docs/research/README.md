# Research

Investigación del módulo 1 («Investigar»): la decisión a tomar era **qué
tipo de asistente aporta valor a un club amateur sin coste de operación**.

## Fuentes consultadas

- Material del máster AI Expert, semanas 1, 2 y 5 (fundamentos de LLM,
  context engineering, RAG, function calling, modelos locales y seguridad).
- Proyectos finales de ediciones anteriores publicados por DevExpert
  (asistentes con RAG y function calling, uso de modelos locales).
- Documentación pública de Ollama sobre su API compatible con OpenAI,
  embeddings y tool calling.
- OWASP Top 10 for LLM Applications (prompt injection, salida insegura,
  agencia excesiva).

## Tres hallazgos

1. **Las preguntas son de dos tipos distintos.** Las de «cómo funciona»
   (apuntarse, equipación, normas) se responden con texto: encajan con RAG.
   Las de «cuándo» y «cuánto» (partidos, horarios, cuotas) cambian y son
   datos: encajan con function calling sobre una fuente estructurada. Mezclar
   ambas en un único prompt con todo el contenido invita a inventar fechas.
2. **Un modelo de 3B en local es suficiente si se le acota.** Con contexto
   corto, pocas herramientas bien descritas y salida validada, un modelo
   pequeño responde bien a dudas frecuentes. Lo que no hace bien es razonar
   sobre muchos datos a la vez: por eso los datos se piden con herramientas.
3. **La confianza depende de poder comprobar.** Citar el documento fuente y
   rechazar lo que no se sabe vale más que una respuesta más fluida.

## Dos dudas que quedan abiertas

1. Si la latencia en CPU (varios segundos) es aceptable para quien pregunta
   desde el móvil. Se medirá en las evals.
2. Si el modelo pequeño distingue bien «escuela» de «sub-12» y «sub-16» al
   elegir parámetros de herramientas.

## Decisión provisional

Construir un asistente híbrido: RAG con citas para el texto del club y tres
herramientas de solo lectura para los datos, con un modelo local gratuito y un
juego de evals que diga si la calidad es suficiente.

## Pendiente opcional

Repetir la investigación con Deep Research en Gemini Notebook y prototipar el
flujo en Stitch o Google AI Studio, guardando aquí las capturas.
