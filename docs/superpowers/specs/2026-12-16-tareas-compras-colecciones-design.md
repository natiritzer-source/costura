# Proyectos: tareas, compras, colecciones y la lista de la tienda

Tickets CO-33, CO-44 y CO-37. Se hacen en ese orden: la lista de la tienda (CO-37)
agrupa por colección (CO-44).

## CO-33: tareas y compras del proyecto

El proyecto suma dos listas (registros viejos: vacías):

- `tasks`: `{ id, text, done }`, hasta 100.
- `purchases`: `{ id, text, done, price, kind: 'fabric' | 'notion' | 'other',
  itemId, meters }`, hasta 100. `itemId` apunta a una tela o mercería del
  inventario (comprar más de algo que ya tienes); `meters` es cuánto comprar si
  es tela.

En la página del proyecto, dos secciones nuevas después de los materiales:

- **Tareas**: agregar, marcar, editar el texto y quitar. «Usar tareas
  preestablecidas» agrega las de una plantilla; «Guardar como preestablecidas»
  guarda las de este proyecto con un nombre.
- **Compras**: agregar, marcar comprado, precio, de qué tipo es y a qué tela o
  mercería apunta. «Traer lo que falta» agrega lo que los materiales marcan como
  por comprar o faltante (sin repetir lo que ya está en la lista). Total de lo
  que falta comprar.

Las plantillas viven en `plantillas.json` (`/api/task-templates`):
`{ id, name, tasks: string[] }`. En Ajustes se renombran y se borran.

«IA: proponer pasos» depende de CO-10 (conectar Claude Code, espera tu sí):
pasa a un ticket propio de la épica IA.

## CO-44: colecciones de proyectos

- `colecciones.json` (`/api/collections`): `{ id, name, order, hidden }`.
- El proyecto suma `collectionId` (o `null`). El server rechaza una colección
  que no existe; al borrar una colección, sus proyectos quedan sin colección.
- En Proyectos, una fila de colecciones arriba: «Todas», cada colección con su
  cantidad, y «Sin colección». «Colecciones» abre la administración: crear,
  renombrar, subir y bajar, ocultar y borrar. Las ocultas no se muestran en
  «Todas» salvo que elijas «Ver ocultas».
- En la página del proyecto, un selector «Colección» lo mueve.

## CO-37: tareas y compras, todas juntas

La sección «Tareas y compras» (`/tareas`) deja de ser «pronto»:

- Las tareas y compras de todos los proyectos, más las sueltas
  (`sueltas.json`, `/api/loose`: `{ id, list: 'task' | 'purchase', … }` con los
  mismos campos que en el proyecto).
- Agrupar por estado del proyecto o por colección. «Ocultar lo hecho».
- «Pasar al inventario» en una compra: si es tela, en un paso: si apunta a una
  tela tuya le anota los metros comprados en su registro (CO-42); si no, crea la
  tela con la alta rápida (CO-43) y la vincula. Queda marcada como comprada. Si
  es mercería, la marca y abre «Agregar mercería» (hay que elegir la categoría).
- Una columna, controles grandes y nada que dependa del mouse: se usa en el
  celular. El acceso desde el celular en sí es CO-22.
