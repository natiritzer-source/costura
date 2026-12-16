# Telas: tejido, metros y retazos, alta rápida y deseos

Tickets CO-41, CO-42 y CO-43. Todo vive en la tela (`telas.json`); los registros
viejos reciben los campos nuevos vacíos (`FABRIC_DEFAULTS`).

## CO-41: tejido, estampado, elasticidad, caída y transparencia

Campos nuevos, todos opcionales:

| Campo            | Valores                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `structure`      | tafetán, sarga, raso, punto, punto doble, rib, felpa, jacquard, red o tul, no tejida          |
| `print`          | liso, rayas, cuadros, lunares, flores, geométrico, animal, abstracto, infantil, otro          |
| `stretchPercent` | número de 0 a 300 (0 = no estira)                                                             |
| `drape`          | `stiff` poca caída · `medium` media · `fluid` mucha caída                                     |
| `sheerness`      | `opaque` opaca · `semi` semitransparente · `sheer` transparente                               |

El tipo sigue siendo el nombre comercial (jersey, gabardina); el tejido es la
estructura. Los valores permitidos están en el modelo del server y del navegador;
las etiquetas en `catalog.ts`.

En la lista, un botón «Más filtros» muestra tejido, estampado, elasticidad (con o
sin), caída y transparencia, para que la barra no crezca.

## CO-42: registro de metros y retazos

- `meters` sigue siendo lo que había al cargarla.
- `log`: entradas `{ id, date, kind: 'added' | 'used', meters, note }`. Lo que
  queda es `meters + agregados − usados del registro − usados en proyectos`.
  Así lo usado en proyectos (CO-32) se sigue calculando solo.
- En el detalle: agregar entrada, editarla, borrarla o «Reiniciar el registro»
  (borra todas, con confirmación).
- `scrap`: `small | medium | large | null`. Una tela convertida en retazo muestra
  «Retazo chico/mediano/grande» en lugar de metros. «Volver a metros» lo quita.
- Filtro «Cantidad»: todas, en metros, solo retazos.

## CO-43: alta rápida y lista de deseos

- En «Agregar tela», un selector «Rápida / Completa» (se recuerda). La rápida pide
  nombre o tipo, largo y ancho, y «Es un deseo». Guarda y vuelve a la lista con
  un aviso, lista para cargar otra.
- El server acepta una tela sin tipo si tiene nombre.
- `wish: boolean`. Las telas deseadas no cuentan en la lista principal, el inicio,
  la ruleta ni los materiales del proyecto. En Telas, «Lista de deseos (n)» las
  muestra. En el detalle, «Ya la compré» la saca de la lista de deseos y abre la
  edición para poner los metros.
