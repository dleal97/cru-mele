# Domain Model

## Core Concepts

| Concepto      | Dónde vive                                | Campos clave                                                                       |
| ------------- | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| Equipo        | `data/club.json` → `teams`                | `id`, `name`, `category`                                                           |
| Entrenamiento | `data/club.json` → `trainings`            | `teamId`, `weekday` (1 = lunes … 7 = domingo), `start`, `end`, `venue`             |
| Partido       | `data/club.json` → `matches`              | `id`, `teamId`, `date` (ISO 8601 con zona), `opponent`, `home`, `venue`, `result?` |
| Cuota         | `data/club.json` → `fees`                 | `category`, `amountEur`, `period`, `notes`                                         |
| Documento     | `knowledge/*.md`                          | `slug` (nombre de fichero), `title` (primer `#`)                                   |
| Fragmento     | índice generado (`.cache/rag-index.json`) | `id` (`<slug>#<n>`), `slug`, `title`, `text`, `embedding`                          |
| Respuesta     | `/api/chat`                               | `answer`, `sources[]`, `toolUses[]`, `confidence`                                  |

## Relationships

- Un equipo tiene 1..n entrenamientos y 0..n partidos.
- Una cuota aplica a una categoría; una categoría agrupa equipos
  (`senior` → sénior masculino y femenino; `escuela` → sub-12 y sub-16).
- Un documento se divide en 1..n fragmentos.
- Una respuesta cita 0..n fuentes (documentos) y registra 0..n llamadas a
  herramientas.

## States and Lifecycles

- **Partido**: `programado` (sin `result`, fecha futura) → `jugado` (con
  `result`). Un partido con fecha pasada y sin resultado se trata como
  `pendiente de resultado`.
- **Índice RAG**: inexistente → generado con `pnpm rag:index` → obsoleto si
  cambia algún documento (se detecta por hash del contenido).
- **Petición de chat**: recibida → rechazada por guardarraíles **o**
  recuperación → bucle de herramientas → respuesta estructurada → validada →
  devuelta.

## Important Scenarios

1. Persona interesada pregunta cómo apuntarse → respuesta con fuente
   `como-apuntarse`.
2. Familia pregunta cuándo entrena la sub-12 → herramienta
   `get_training_schedule` con `teamId: escuela-sub12`.
3. Aficionado pregunta por el próximo partido del sénior masculino →
   herramienta `get_next_match`.
4. Alguien pregunta cuánto cuesta la temporada → herramienta `get_fees`, y
   fuente `cuotas` para descuentos.
5. Pregunta fuera de ámbito → rechazo amable sin llamar al modelo de chat.
6. Mensaje que intenta cambiar las instrucciones → rechazo sin revelar el
   prompt.

## Edge Cases

- Equipo ambiguo («¿cuándo entrena la escuela?») → la herramienta devuelve
  todos los equipos de esa categoría.
- No quedan partidos en la temporada → la herramienta lo dice; el modelo no
  inventa uno.
- El modelo cita una fuente que no se recuperó → el servidor la descarta.
- El modelo no responde o el JSON es inválido → mensaje de error claro y
  ninguna fuente inventada.
- Índice RAG ausente → la app responde con un aviso de que falta indexar.
