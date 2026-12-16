# Impresión 3D: filamentos y proyectos 3D (CO-73, CO-74)

Aprobado el 2026-12-16 («hazlo»).

## Para qué
Saber cuánto filamento queda de cada bobina antes de imprimir o comprar, y llevar
los proyectos de impresión 3D junto a los de costura y tejido.

## Approaches
- **Elegido:** Filamentos es un inventario más (como Lanas), en el menú dentro de
  Inventario; los proyectos 3D son proyectos con un tipo, en la misma lista.
  Reusa estados, tareas, compras, colecciones y para quién.
- Descartado: una sección aparte con su propio modelo de proyecto. Duplica todo lo
  que ya tienen los proyectos y separa lo que la usuaria quiere ver junto.
- Descartado: guardar solo «gramos que quedan» sin registro. No deja ver qué se
  gastó ni corregir un error.

## CO-73 Filamentos
- Archivo `filamentos.json`, clave `filaments`, ruta `/api/filaments`, páginas `/filamentos`.
- Campos: los comunes (nombre, color, tienda, link, notas, fotos, archivada, precio
  por bobina, fecha de compra, dónde la guardas, etiquetas) más material (PLA, PETG,
  TPU, ABS, ASA, Nylon, PC, PLA+, Seda, Madera, Fibra de carbono, Otro), marca,
  color en hex para la muestra, diámetro (1,75 o 2,85 mm), peso neto (g), bobina
  vacía (g), gramos al cargarla, registro de gramos (agregado o usado, con fecha y
  nota), temperatura de boquilla y de cama (texto), abierta el, secada el.
- Lo que queda = gramos al cargarla + agregados − usados (función pura, con tests).
  Sin gramos al cargarla y sin registro, queda «sin dato».
- Pesar: escribes lo que marca la balanza; si la bobina vacía está cargada, se anota
  como usado la diferencia con lo que quedaba.
- Aviso «queda poco» por debajo de 100 g.
- Lista: búsqueda, material, color, lugar, etiqueta, archivadas, orden por recientes,
  nombre o más gramos; arriba un resumen de kg por material.
- Duplicar (sin fotos ni registro), archivar, eliminar.
- Entra en `/api/export`.

## CO-74 Proyectos 3D
- Cada proyecto tiene `craft`: `sewing` (costura, el de siempre), `knitting`
  (tejido) o `print3d`. Lo guardado antes es costura. Se elige al crearlo o
  editarlo, y la lista de Proyectos se filtra por tipo.
- Un proyecto 3D comparte estados, fechas, fotos, para quién, etiquetas, tareas,
  compras y colecciones. En lugar de patrones, telas y mercería muestra:
  - **Modelos:** nombre, link (Printables, MakerWorld, Thingiverse…) y archivos
    STL, 3MF o PDF subidos (hasta 50 MB cada uno, 5 por modelo).
  - **Piezas:** nombre, cuántas, y estado por imprimir, impresa o fallida.
  - **Filamentos:** una bobina tuya o una por comprar, para qué, gramos que
    necesitas y que usaste; avisa si no alcanza.
  - **Impresión:** impresora (por defecto «Bambu Lab X1»), ajustes en texto libre
    (capa, relleno, soportes) y horas de impresión.
  - **Costo de filamento:** gramos usados × precio de la bobina ÷ peso neto.
- Lo usado no se resta de la bobina: lo que queda es «bobina menos lo usado en
  proyectos», como en telas, así corregir o borrar un proyecto lo corrige solo.
  La página de la bobina dice en qué proyectos se usó.
- Mis decisiones: los campos 3D se guardan en todos los proyectos (vacíos en
  costura) para no tener dos modelos; «tejido» es solo el tipo hasta CO-54.

## Mis decisiones
- El precio es por bobina.
- El aviso de poco filamento es fijo en 100 g; configurarlo queda para después.
