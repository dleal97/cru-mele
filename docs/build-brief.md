# Build Brief

## Problem

Las mismas preguntas llegan una y otra vez a los responsables del club:
a qué hora entrena cada equipo, cuánto cuesta la temporada, qué hace falta
para probar, qué equipación llevar o cuándo es el próximo partido. La
información existe, pero está repartida entre documentos sueltos y mensajes
antiguos, y responder depende de que alguien esté disponible.

## Current Workaround / Existing System

Mensajes privados y grupos de mensajería que responden voluntarios del club.
No hay un sitio único con respuestas fiables ni un registro de qué se ha
contestado.

## Target Users

- **Persona interesada (principal)**: quiere probar el rugby y necesita saber
  cómo apuntarse, qué llevar y dónde se entrena.
- **Jugador o familia de la escuela**: consulta horarios, próximo partido,
  cuotas y normas.
- **Socio o aficionado**: consulta el calendario y los resultados.

Todos son **visitantes** sin cuenta.

## Goals

- Responder en lenguaje natural a dudas frecuentes del club.
- Citar el documento del club que respalda cada respuesta de texto.
- Consultar datos estructurados (partidos, entrenamientos, cuotas) con
  herramientas en vez de dejar que el modelo los recuerde o invente.
- Negarse con amabilidad a lo que está fuera de ámbito y resistir intentos de
  manipular las instrucciones.
- Funcionar sin coste: modelos abiertos ejecutados en local.
- Medir la calidad con un juego de preguntas de referencia.

## Non-Goals

- Cuentas, login o datos personales de nadie.
- Escribir datos: inscripciones, pagos o reservas reales.
- Panel de administración del contenido.
- Integración con Google Drive, la web del club o la federación.
- Fine-tuning de modelos.
- Despliegue en producción.

## MVP Slice

1. Chat web responsive, móvil primero.
2. Respuestas con RAG sobre `knowledge/`, con fuentes citadas.
3. Tres herramientas de solo lectura sobre `data/club.json`.
4. Salida estructurada validada en servidor.
5. Proveedor de modelos configurable; Ollama local por defecto.
6. Guardarraíles frente a inyección de instrucciones y preguntas fuera de
   ámbito.
7. Evals automáticas con 20 preguntas de referencia.

## Validation Plan

- Arrancar en local con `./init.sh` y `pnpm dev` y hacer al menos una pregunta
  de cada tipo: texto con fuente, próximo partido, horarios, cuotas, fuera de
  ámbito e inyección.
- Ejecutar `pnpm eval` contra el modelo local.
- Revisar en navegador a 390×844 y 1280×800.

## Success Criteria

- `pnpm eval` acierta al menos el 80 % de las preguntas de referencia con
  `qwen2.5:3b` en CPU.
- Ninguna respuesta muestra una fuente que no exista en `knowledge/`.
- Una persona nueva sabe cómo apuntarse y cuándo entrena su equipo en menos de
  un minuto de chat.

## Notes

- Los datos del club son ficticios y así se indica en el README y en
  `CONTEXT.md`.
- Es el proyecto final del máster AI Expert (DevExpert): además de la app, el
  arnés de desarrollo con agentes es un entregable.
