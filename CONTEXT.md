# Context

Glosario del dominio de Melé. Cuando un término aparece en specs, código o
prompts, significa exactamente lo que dice aquí.

> Todos los datos del club que usa este repositorio son **ficticios**. El club
> existe, pero partidos, rivales, horarios, cuotas, campo y contactos se han
> inventado para el proyecto final del máster AI Expert.

## Glossary

### Melé

El asistente: una web app de chat que responde dudas sobre el club con
información citada y datos consultados con herramientas. Es el producto
completo de este repositorio.

### Club

CD Córdoba Rugby Unión (CRU). Club de rugby amateur de Córdoba con equipo
sénior masculino, equipo sénior femenino y escuela.

### Equipo

Grupo que entrena y compite junto. Identificadores estables:
`senior-masculino`, `senior-femenino`, `escuela-sub12`, `escuela-sub16`.

### Entrenamiento

Sesión semanal recurrente de un equipo: día de la semana, hora de inicio y
fin, y lugar. No es un evento con fecha.

### Partido

Encuentro con fecha de un equipo contra un rival, en casa o fuera. Tiene
resultado solo cuando ya se ha jugado.

### Próximo partido

El primer partido de un equipo cuya fecha es igual o posterior al momento de
la consulta.

### Cuota

Importe que paga un miembro por temporada según su categoría
(`senior`, `escuela`, `socio`). Puede tener descuentos.

### Socio

Persona que apoya al club con una cuota anual sin jugar.

### Base de conocimiento

Los documentos Markdown de `knowledge/`. Son la única fuente de texto libre
que Melé puede citar.

### Fragmento (chunk)

Trozo de un documento de la base de conocimiento, con su id estable
(`<documento>#<n>`), que se indexa con un embedding.

### Fuente

Documento de la base de conocimiento que respalda una respuesta. Se muestra
con su título y su id; nunca es una URL inventada.

### Herramienta (tool)

Función de solo lectura que el modelo puede pedir que se ejecute para obtener
datos estructurados del club: `get_next_match`, `get_training_schedule` y
`get_fees`.

### Respuesta

Lo que devuelve `/api/chat`: texto, fuentes, herramientas usadas y confianza,
validado con schema antes de llegar al navegador.

### Fuera de ámbito

Pregunta que no trata del club ni del rugby que se practica en él (por
ejemplo, recetas o política). Melé la rechaza con amabilidad.

## Rejected / Ambiguous Terms

### "Clasificación"

No se usa: el MVP no calcula clasificaciones de liga. Se habla de
`Partido` y su resultado.

### "Usuario" / "Cuenta"

No hay cuentas en el MVP. Quien escribe en el chat es un **visitante**.

### "IA"

Demasiado vago. Usar `modelo de chat`, `modelo de embeddings`, `RAG` o
`herramienta` según lo que se quiera decir.
