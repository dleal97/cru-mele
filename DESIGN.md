# Design

Dirección visual mínima para Melé. La UI es una sola pantalla de chat.

## Principios

- **Móvil primero.** La mayoría de preguntas llegan desde el móvil, en el
  campo o de camino. Columna única, máximo 720 px en escritorio.
- **Legible antes que vistoso.** Texto de 16 px, contraste AA, nada de
  animaciones que retrasen la lectura.
- **Confianza visible.** Cada respuesta enseña sus fuentes y los datos
  consultados; el aviso de datos ficticios está siempre visible.

## Paleta

Colores del club como acento, el resto neutro. Definidos como variables CSS
en `src/app/globals.css`; modo oscuro con `prefers-color-scheme`.

| Token       | Claro     | Oscuro    | Uso                                        |
| ----------- | --------- | --------- | ------------------------------------------ |
| `--bg`      | `#f7f7f5` | `#121212` | Fondo                                      |
| `--surface` | `#ffffff` | `#1e1e1e` | Burbujas y tarjetas                        |
| `--text`    | `#1a1a1a` | `#ececec` | Texto principal                            |
| `--muted`   | `#5f6368` | `#a0a0a0` | Texto secundario                           |
| `--accent`  | `#0b5d1e` | `#4cbb6c` | Botón enviar, enlaces, burbuja del usuario |
| `--danger`  | `#b3261e` | `#f2b8b5` | Errores                                    |

## Componentes

- **Cabecera**: nombre «Melé», subtítulo «Asistente del CD Córdoba Rugby
  Unión» y la etiqueta «Datos ficticios».
- **Estado vacío**: saludo y 4 preguntas sugeridas como botones.
- **Mensaje del visitante**: burbuja alineada a la derecha con el acento.
- **Respuesta de Melé**: burbuja a la izquierda; debajo, «Fuentes» (títulos de
  documentos) y «Datos consultados» (herramientas usadas).
- **Indicador de espera**: «Melé está pensando…» con `aria-live="polite"`.
- **Error**: mensaje en la burbuja con botón «Reintentar».
- **Entrada**: textarea de una a cuatro líneas y botón «Enviar»; Enter envía,
  Mayús+Enter salta de línea.

## Accesibilidad

- Todos los controles accesibles por teclado con foco visible.
- La lista de mensajes es una región `aria-live`.
- Etiquetas reales en los campos; los botones de sugerencia son `<button>`.
