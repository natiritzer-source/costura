# Telas por comprar en un proyecto (CO-91)

Diseño corto, aprobado por la usuaria el 2026-12-17.

## Para qué

Planear un proyecto entero antes de ir a comprar: anotar la tela que falta, con el
link de la tienda y los metros que quiere comprar, y que al comprarla pase al stock
sin cargarla dos veces.

## Cómo está hoy

- En la sección Telas del proyecto, «Agregar por comprar» crea una fila con
  `fabricId: null`, el nombre o link en `wanted`/`url` y `neededMeters`. Vive solo
  dentro del proyecto (`ProjectFabric` en `apps/server/src/projects/model.ts`).
- La lista de deseos de Telas (`wish: true`, CO-43) existe aparte, y el buscador del
  proyecto la excluye (`!f.wish` en `FabricsSection.tsx`).
- `missingPurchases` (`apps/web/src/features/projects/lists.ts`) pasa la tela por
  comprar a la lista de compras sin el link ni el precio.

## Objetivos

1. «Agregar por comprar» en un proyecto crea una tela en la lista de deseos (`wish:
   true`) con el link de la tienda (`storeUrl`, y la tienda en `store`), la foto de la
   página si la trae, y el precio por metro si se sabe. La fila del proyecto queda
   vinculada a esa tela (`fabricId`), con los metros que necesita.
2. El buscador de telas del proyecto muestra las telas de la lista de deseos, marcadas
   «por comprar».
3. La fila de una tela de la lista de deseos muestra «Por comprar: X m» y el link.
4. La lista de compras del proyecto muestra nombre, metros, link y costo estimado
   (metros × precio por metro).
5. En la tela (y desde la fila del proyecto) un botón «La compré» pide los metros
   comprados: la tela deja la lista de deseos, entra al stock con esos metros (se
   reutiliza `toStock` de «Pasar al inventario», CO-37) y la compra del proyecto queda tachada. El proyecto sigue
   vinculado a la misma tela.

## No objetivos

- No se migran las filas viejas por comprar (`fabricId: null`): siguen viéndose y
  funcionando como hoy, y se pueden «Vincular a una tela tuya».
- Nada de leer precios automáticamente más allá de lo que ya hace importar desde un
  link (CO-16). Sin IA.
- Mercería por comprar queda igual (puede ser otro ticket).

## Anti-objetivos

- Que una tela no comprada cuente como stock disponible en otros proyectos o en
  «cuánto queda».
- Cargar la misma tela dos veces.

## Enfoques considerados

- **A. Tela en la lista de deseos, vinculada al proyecto (elegido).** Una sola tela,
  reutilizable entre proyectos, que se convierte en stock al comprarla. Toca Telas y
  Proyectos.
- **B. Mejorar solo la fila del proyecto** (precio y link en la compra). Más chico,
  pero la tela sigue atrapada en un proyecto y hay que cargarla de nuevo al comprar.
- **C. Pasar la fila a la lista de deseos recién al comprar.** Evita duplicar pero no
  deja ver lo pendiente en Telas ni usarlo en dos proyectos.

## Restricciones

- Modelo duplicado: cambiar juntos `apps/server/src/fabrics/model.ts` y
  `apps/web/src/features/fabrics/types.ts` si hace falta un campo nuevo (en principio
  alcanza con `wish`, `storeUrl`, `store`, `price`).
- Toca los mismos archivos que CO-87 (sección Telas del proyecto, `StashPicker`,
  `lists.ts`): se programa cuando CO-87 esté cerrado.
- Una tela de la lista de deseos no aporta metros a `stockMeters`/«quedan».

## Decidido en el plan

- «La compré» va en la fila del proyecto (pide los metros) y el «Ya la compré» que ya
  existe en la página de la tela además tacha las compras de esa tela.
- El precio por metro no se pide al agregar desde el proyecto: se completa después en
  la tela.
- La tela se crea en la lista de deseos al agregarla, no al guardar el proyecto: si se
  cancela la edición, queda en la lista de deseos.
