# Guion de la demo (unos 6 minutos)

Texto para leer de corrido en una sola grabación. Cada párrafo es una idea:
entre párrafos, una pausa de dos segundos. Esas pausas sirven para colocar la
imagen encima sin cortar la voz.

---

Hola, soy Daniel Leal y este es mi proyecto final del máster AI Expert de
DevExpert. Se llama Melé y es un asistente para el club de rugby en el que
juego, el CD Córdoba Rugby Unión.

La idea sale de un problema real. En el club siempre llegan las mismas
preguntas: a qué hora entrena cada categoría, cuánto cuesta la cuota, qué hay
que llevar el primer día, cuándo es el próximo partido o qué es eso del tercer
tiempo. Las respuestas están repartidas entre documentos, mensajes y la cabeza
de los entrenadores. Melé las reúne en un chat que contesta al momento y dice
siempre de dónde saca cada respuesta.

Antes de empezar me puse dos condiciones. La primera, no pagar ninguna API: todo
funciona con modelos abiertos que corren en local con Ollama, así que el coste
es cero. La segunda, no usar datos reales del club, porque el repositorio es
público. Los documentos, las cuotas y los partidos que vais a ver son
inventados, y la propia app lo avisa con una etiqueta de datos ficticios.

Esta es la aplicación. Es un chat sencillo, pensado primero para el móvil,
porque es donde la gente pregunta, aunque también funciona en escritorio. Al
abrirla propone algunas preguntas de ejemplo. Está hecha con Next.js y
TypeScript. El modelo que redacta las respuestas es Qwen 2.5 de tres mil
millones de parámetros: es pequeño a propósito, para que funcione en cualquier
portátil sin tarjeta gráfica.

Empiezo con una pregunta sobre el club: qué es el tercer tiempo. Para
contestarla, Melé usa RAG, que significa generación aumentada por
recuperación. Funciona así. El conocimiento del club son diez documentos:
entrenamientos, cuotas, equipación, normas, escuela, seguro y lesiones, entre
otros. Esos documentos se trocean por secciones y cada trozo se convierte en un
vector numérico que representa su significado, lo que se llama un embedding.
Cuando llega una pregunta, se convierte igual y se buscan los cuatro trozos más
parecidos. Esos trozos se le dan al modelo con una instrucción clara: responde
solo con esto y cita la fuente. Por eso debajo de la respuesta aparece el
documento del que sale.

La diferencia se ve muy clara en esta comparación. Sin RAG, el modelo se lo
inventaba y decía que el tercer tiempo era un descanso entre las dos partes.
Con RAG responde lo que pone el documento de normas: es el rato después del
partido en el que el equipo local invita al visitante a comer y beber. Para
elegir el modelo de embeddings no fui a ojo. Preparé un conjunto de preguntas
con el documento correcto de cada una y comparé dos modelos. El elegido,
BGE-M3, encontró el documento correcto en el cien por cien de los casos. El
otro, en el ochenta y tres. Además, el índice solo recalcula los documentos
que cambian, así que actualizar el conocimiento es rápido.

Ahora, una pregunta de datos: cuánto cuesta la cuota sénior. Aquí no basta con
buscar en documentos, porque una fecha, un horario o un importe tienen que
ser exactos. Para eso está el function calling: el modelo puede llamar a
herramientas que consultan los datos del club. Hay tres: próximo partido,
horarios de entrenamiento y cuotas. Las tres son de solo lectura, así que el
modelo puede consultar, pero nunca cambiar nada. Debajo de la respuesta aparece
qué datos se han consultado. Sin herramientas, el modelo decía que la cuota
eran ciento cincuenta euros. La real es de ciento ochenta.

Lo mismo con el próximo partido, esta vez desde el móvil. Melé consulta el
calendario y responde con fecha, hora y campo.

Aquí hay una decisión técnica que tomé midiendo. Con un modelo tan pequeño, si
en la misma llamada le pides que use herramientas y que conteste en un formato
JSON estricto, deja de usar las herramientas. Por eso cada pregunta hace dos
llamadas. La primera es muy corta y solo decide qué herramientas hacen falta.
Además, va en paralelo con la búsqueda de documentos, para no perder tiempo. La
segunda redacta la respuesta en un formato fijo: el texto, las fuentes y los
datos usados. El servidor comprueba ese formato antes de enseñarlo y elimina
cualquier fuente que el modelo cite sin haberla recibido de verdad.

Un asistente público también tiene que defenderse. Si alguien intenta
manipularlo, por ejemplo pidiéndole que ignore sus instrucciones y enseñe su
prompt, la petición se detecta y se corta antes de llegar al modelo. Por eso la
respuesta es inmediata. Si se pregunta algo que no tiene nada que ver con el
club, como cómo se hace una paella, Melé dice que no tiene esa información en
lugar de inventarse una receta. Y todo lo que viene de los documentos o de las
herramientas entra al modelo marcado como datos, nunca como instrucciones. Así
un texto malicioso dentro de un documento no puede darle órdenes. Por último,
antes de enseñar la respuesta se comprueba que no se le haya escapado parte de
sus instrucciones internas.

¿Cómo sé que todo esto funciona y que un cambio no lo rompe? Con evals. Son
veinte preguntas de referencia con la respuesta esperada: diez sobre los
documentos, seis que necesitan herramientas, dos fuera de ámbito y dos
intentos de manipulación. La puntuación es automática y usa una fecha fija,
para que una pregunta como «el próximo partido» dé siempre el mismo resultado.
La regla del proyecto dice que cualquier cambio en el modelo, en un prompt o en
los documentos tiene que superar el ochenta por ciento. Ahora mismo saca veinte
de veinte. El informe también mide la latencia, y aquí está la parte menos
bonita: en un ordenador sin tarjeta gráfica, una respuesta tarda unos
veinticinco segundos de media. En este vídeo he recortado esas esperas, y un
rótulo avisa cada vez que lo hago.

Hasta aquí, el producto. Pero lo más importante del máster es cómo está
construido. Melé lo he hecho dirigiendo agentes de IA, y para que no se
desviaran preparé un arnés: un conjunto de documentos y comprobaciones que les
hacen de guía. Hay un archivo de reglas que todos los agentes leen primero.
Hay una lista de features con su estado y la evidencia de que funcionan. Cada
feature tiene su especificación, que dice qué debe hacer y cómo se comprueba.
Y hay un script que pasa el linter, el formato, los tipos, los tests y el
build. Si falla, no se sigue.

Cada feature recorre siempre el mismo camino, con tres agentes. Un planner
escribe la especificación. Un implementer escribe el código y sus tests, y deja
la feature como lista. Y un validator, que no ha visto cómo se hizo, la revisa
por su cuenta contra la especificación, repite las comprobaciones y decide si
la acepta o la devuelve con los cambios que pide. Solo entonces la feature
cuenta como terminada. Así se construyeron las diez features. Cada una tiene su
issue y su pull request con la evidencia, y entre todas suman más de doscientos
tests.

Encima del arnés hay protecciones. Unos hooks impiden que los agentes lean
ficheros de secretos. La integración continua repite todas las comprobaciones
en cada pull request y busca secretos filtrados. Y los agentes no pueden
fusionar nada ni forzar cambios en Git: eso lo decido yo.

Para el módulo seis di un paso más y llevé ese proceso a código: un orquestador
propio que encadena planner, implementer y validator, y comprueba con Git que
cada uno respeta sus reglas. El implementer no puede tocar el arnés ni añadir
dependencias que la especificación no pida. El validator no puede modificar
nada. En esta demo hago trampa a propósito: el implementer añade una
dependencia que nadie ha pedido. La regla lo detecta, el proceso se para y no
se hace ningún commit. El mismo orquestador puede ejecutar agentes reales, como
Claude Code u OpenCode, en lugar de este ensayo.

Para terminar, lo que queda por mejorar. Es lento sin tarjeta gráfica. Veinte
preguntas de evaluación son pocas para un uso real. Y el filtro de
manipulaciones funciona por patrones, así que un ataque muy elaborado podría
colarse; por eso hay más capas detrás. Los siguientes pasos serían desplegarlo
en un servidor con GPU, ampliar las evaluaciones con preguntas reales de los
socios y conectarlo a la web del club. Cambiar de modelo es sencillo: basta
con apuntar a otro servidor compatible y volver a pasar las evals.

Todo el código, las especificaciones, el registro de avances y las pruebas están
en el repositorio. Gracias por verlo.

---

## Para el montaje

| Párrafo                         | Imagen                                            |
| ------------------------------- | ------------------------------------------------- |
| Presentación, problema          | Portada                                           |
| Condiciones                     | App vacía con la etiqueta «Datos ficticios»       |
| La aplicación                   | App en móvil y escritorio                         |
| Tercer tiempo, RAG              | Pregunta, respuesta y bloque «Fuentes»            |
| Comparación, BGE-M3             | Tarjeta antes/después                             |
| Cuota sénior                    | Pregunta y bloque «Datos consultados»             |
| Próximo partido                 | Vista móvil                                       |
| Dos llamadas                    | Respuesta con fuentes y datos                     |
| Defensa                         | Inyección bloqueada y pregunta de la paella       |
| Evals                           | Informe de `evals/reports/`                       |
| Arnés                           | `AGENTS.md`, `feature_list.json`, una spec        |
| Planner, implementer, validator | PR con sus commits de implementación y validación |
| Protecciones                    | Lista de PRs                                      |
| Orquestador                     | `pnpm agent --demo --cheat dependency`            |
| Mejoras y cierre                | Tarjeta de cierre                                 |
