# Diseño nuevo de Costura con HeroUI (CO-97)

Aprobado por la usuaria el 2026-12-28, con el enfoque A. La maqueta de Telas la aprobó
el mismo día.

## Para qué

El diseño mínimo de CO-04 cumplió, pero se ve feo. La usuaria quiere algo joven,
femenino y simple. Eligió HeroUI entre cinco kits gratis.

## Objetivos

- Toda la app se ve como la maqueta, en claro y en oscuro, en celular y en computadora.
- Botones, campos, filtros, tarjetas, menú y diálogos salen de HeroUI.
- La app sigue haciendo lo mismo, con los mismos textos y en los mismos lugares.

## No objetivos

- Reordenar pantallas, cambiar textos o agregar funciones. El rediseño de la página del
  proyecto (CO-49) sigue siendo su propio ticket.
- Cambiar el server, los datos o las direcciones. La única excepción son los colores de
  la página de la contraseña.

## Anti-objetivos

- Que algo se vea más lindo pero cueste más usarlo, sobre todo en el celular.
- Que convivan dos estilos cuando el ticket esté cerrado.

## El estilo

Aprobado en la maqueta:

- **Fondo** blanco. De noche, violeta casi negro.
- **Color principal** violeta: acción principal, sección activa, lo elegido y el foco.
- **Tonos de apoyo** violeta muy suave para botones secundarios, metros y etiquetas.
- **Rosa suave** solo para «Retazo».
- **Bordes de los campos** claros, lila grisáceo, casi iguales a los de las tarjetas.
- **Formas:** botones, campos de una línea y filtros en píldora; tarjetas redondeadas.
- **Letras:** Bricolage Grotesque en títulos, Figtree en el resto. Las dos van dentro de
  la app, sin pedirlas a otro sitio.
- **Zigzag** de tijera dentada donde termina la foto en las tarjetas.

Valores del tema (los de la maqueta):

| Uso | Claro | Oscuro |
|---|---|---|
| Fondo | `oklch(1 0 0)` | `oklch(0.18 0.022 300)` |
| Tarjeta | `oklch(1 0 0)` | `oklch(0.23 0.028 300)` |
| Texto | `oklch(0.25 0.05 300)` | `oklch(0.95 0.01 300)` |
| Texto suave | `oklch(0.5 0.035 300)` | `oklch(0.74 0.03 300)` |
| Principal | `oklch(0.52 0.21 295)` | `oklch(0.76 0.13 298)` |
| Texto sobre principal | `oklch(1 0 0)` | `oklch(0.2 0.06 300)` |
| Apoyo | `oklch(0.957 0.016 300)` | `oklch(0.31 0.035 300)` |
| Borde de campo | `oklch(0.87 0.03 300)` | `oklch(0.38 0.035 300)` |
| Borde de tarjeta | `oklch(0.91 0.018 300)` | `oklch(0.34 0.035 300)` |
| «Retazo», fondo | `oklch(0.93 0.04 350)` | `oklch(0.37 0.08 355)` |
| «Retazo», texto | `oklch(0.42 0.14 355)` | `oklch(0.91 0.045 350)` |

## Cómo está hoy

- Los colores ya son tokens en `apps/web/src/index.css`, así que cambian en un solo lugar.
- Los estilos de botones, campos y tarjetas están en `components/classes.ts`, que usan 57
  archivos. Los controles son HTML común: 125 botones, 85 campos, 48 listas desplegables
  y 7 textos largos.
- `ConfirmDialog` y `ImageEditor` usan el `<dialog>` del navegador.
- El modo oscuro ya funciona con la clase `dark` en `<html>`, que es la que usa HeroUI.
- Los E2E usan `selectOption` 47 veces, que solo funciona con listas nativas.
- La página de la contraseña la arma el server (`apps/server/src/auth.ts`), sin React.

## Enfoques considerados

- **A. Piezas propias de Costura hechas con HeroUI, pantalla por pantalla (elegido).**
  Un botón, un campo, una lista, un diálogo y una tarjeta en `components/`, que usan todas
  las páginas. Un cambio de estilo futuro se hace una vez. La app funciona después de cada
  parte. En contra: son varias partes, y a mitad de camino conviven piezas nuevas y viejas,
  aunque con los colores nuevos desde el principio.
- **B. Solo las clases de estilo de HeroUI sobre el HTML actual.** Es lo más rápido y casi
  no toca los tests. En contra: las listas desplegables abiertas siguen siendo las del
  sistema, distintas de la maqueta.
- **C. Usar HeroUI directo en cada página, todo de una vez.** Sin piezas intermedias. En
  contra: repite lo mismo en decenas de archivos y es difícil de revisar si algo falla.

## Decisiones

- **Navegación:** los links que parecen botones siguen siendo links de React Router, con
  las clases de botón de HeroUI. Se pueden abrir en otra pestaña como hoy.
- **Listas desplegables:** las de HeroUI, también en el celular. Se pierde la rueda nativa
  del iPhone a cambio de que se vean iguales en todos lados.
- **Fechas y sugerencias al escribir** (lugar, etiquetas, talles, fibras): campo de HeroUI
  por fuera y el calendario o la lista del navegador por dentro, como hoy.
- **Archivos y fotos:** la selección de archivos no cambia, solo su aspecto.
- **Diálogos:** los de confirmar pasan a HeroUI y conservan foco inicial en «Cancelar»,
  Escape para cerrar y bloqueo mientras se elimina. El editor de fotos se queda con el
  `<dialog>` actual y recibe el estilo nuevo.
- **Campos en el celular:** letra de 16 px como mínimo, para que el iPhone no haga zoom.
- **Colores con significado** (errores, avisos, terminado) se mantienen, en los tonos del
  tema, y nunca son la única señal.
- **Movimiento:** solo el que trae HeroUI, y se apaga si el dispositivo pide menos.
- **Tests:** un ayudante en los E2E elige opciones en las listas nuevas y reemplaza a
  `selectOption`. No se borra ni se afloja ninguna comprobación.

## Partes

Cada una termina con `npm run check` y los E2E en verde, y se puede ver en la app.

1. **Base:** HeroUI, tema, letras, piezas comunes, menú, logo, ícono de la pestaña y
   página de la contraseña.
2. **Listas:** Telas, Lanas, Mercería, Filamentos, Wishlist, Proyectos y Medidas.
3. **Fichas y formularios** de esas secciones, con fotos y diálogos.
4. **Proyecto, compras, Inicio y Ajustes.** Al final se borran los estilos viejos.

## Cómo se sabe que está bien

- `npm run check` y los E2E pasan.
- Cada página revisada en 375 px y en 1280 px, en claro y en oscuro, sin desborde lateral.
- Texto con contraste de 4,5 o más. Todo se puede usar con teclado y el foco se ve.
- No quedan `<select>` sueltos ni usos de los estilos viejos de `classes.ts`.
- Se mide el peso de la app antes y después. HeroUI la hace más pesada; solo se importan
  los estilos que se usan.

## A criterio de quien lo construye

Nombres y división de las piezas, orden de las pantallas dentro de cada parte y ajustes
chicos de espacio que no cambien lo aprobado.
