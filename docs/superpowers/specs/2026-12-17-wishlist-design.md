# Wishlist: una sección aparte para lo que quieres comprar (CO-93)

Diseño aprobado por la usuaria el 2026-12-17. Reemplaza la parte de CO-91 que guardaba
las telas por comprar como telas con `wish: true`.

## Para qué

Separar lo que tienes de lo que deseas comprar. Telas, lanas/hilos, mercería y
filamentos que quieres comprar conviven juntos en una sección propia. De cada deseo
solo importa encontrarlo y comprarlo: link, foto, nombre, si ya lo compraste y cuánto.

## Objetivos

- Menú propio «Wishlist» (grupo propio en el menú, debajo de Inventario), ruta
  `/wishlist`.
- Un deseo (`Wish`) tiene: `kind` (`fabric` | `yarn` | `notion` | `filament`),
  `name`, `url` (link de compra), `cover` (foto de referencia: la de la página del
  link o una subida; igual que `Linked.cover` de los proyectos), `bought` y
  `quantity`. Unidad según el tipo: tela m, lana/hilo ovillos, mercería unidades,
  filamento g.
- La lista: tarjetas con foto, nombre, tipo, cantidad y link. Filtros por tipo y
  «Pendientes / Compradas» (por defecto pendientes). Casilla «Comprada» en cada una.
  Agregar, editar y borrar.
- Desde Telas, «Agregar a la wishlist» abre el mismo formulario con tipo Tela.
- Telas solo muestra lo que tienes: se van «Es un deseo», el filtro «Lista de deseos»
  y «Ya la compré». El campo `wish` sale del modelo de tela.
- Las telas con `wish: true` que existan se mueven solas a la Wishlist al arrancar el
  server (nombre, link de la tienda, primera foto, metros) y se borran de Telas. Las
  filas de proyectos que las usaban pasan a apuntar al deseo.
- Proyectos: en Telas, Mercería y Filamentos, «Agregar … por comprar» crea un deseo
  vinculado (`wishId` en la fila). La cantidad se escribe en la fila («Necesito»); la
  Wishlist muestra «Para «Proyecto»: 2,5 m». Un deseo sin proyectos usa su propia
  cantidad. «La compré» en la fila o en la Wishlist solo marca `bought`. «Vincular a
  una tela tuya» reemplaza el deseo por una tela del inventario.
- La lista de compras del proyecto propone lo que falta de los deseos no comprados,
  con su link (`Purchase.url`, nuevo).

## No objetivos

- Pasar un deseo comprado al inventario automáticamente.
- Precio en los deseos.
- Lanas en proyectos (CO-54).

## Anti-objetivos

- Que algo de la Wishlist cuente como stock o aparezca en Telas.
- Dos cantidades distintas para el mismo deseo de un proyecto.

## Enfoques

- **Colección nueva `wishes` (elegido):** su propio archivo y API, filas de proyecto
  con `wishId`. Separa de verdad lo que tienes de lo que deseas.
- Marca «deseo» en cada inventario: mezcla, y cada deseo arrastra todos los campos.
- Compras sueltas de «Tareas y compras»: texto sin foto ni tipo.

## Restricciones

- Modelos duplicados server/web: `wishes/model.ts` ↔ `features/wishes/types.ts`;
  proyectos y telas, los dos juntos.
- Fotos: los deseos cuentan como «en uso» para la limpieza de archivos y entran en la
  exportación.
- Los datos de la usuaria no van a git; tests con carpetas temporales.
