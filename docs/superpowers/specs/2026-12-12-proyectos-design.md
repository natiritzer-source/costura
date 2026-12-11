# Proyectos — diseño

Pedido del 2026-12-12: «pasemos a proyectos». Tickets CO-30, CO-32, CO-33, CO-37, CO-31, CO-34 y CO-44. Basado en cómo funciona Threadloop (revisado el mismo día).

## Para qué

Un proyecto es una prenda, desde la idea hasta terminarla. Junta lo que vas a usar (patrón, telas, mercería), para quién es, en qué estado está, qué falta hacer y comprar, cómo fue (diario y fotos) y cuánto tiempo y dinero llevó. Es lo que conecta todo lo demás de Costura.

## Objetivos

- **Estados** (como Threadloop): idea, en cola, listo para coser, en curso, pausado, abandonado, terminado. Se cambian desde la ficha.
- **Datos del proyecto:** título (lo único obligatorio), descripción, fotos (la primera es la portada), fecha de inicio, fecha límite, fecha de fin, etiquetas y **para quién**.
- **Espacio de trabajo:** los patrones, telas y mercería del proyecto. En la etapa de idea puede haber varias opciones.
- **Lo usado:** en cada tela del proyecto anotas cuántos metros usaste; en cada mercería, cuánto. La tela y la mercería muestran **cuánto queda** y en qué proyectos se usó.
- **Lista de proyectos:** tarjetas con portada, estado y para quién; filtros por estado, etiqueta y para quién; orden por actualización, creación, fecha límite o estado; lista o cuadrícula.
- **Tareas y compras** de cada proyecto, y la sección **Tareas y compras** que junta las de todos.
- **Diario** con entradas fechadas (texto y fotos) y entradas privadas.
- **Tiempo y costo:** registrar tiempo («45m», +15, +30), y un costo que suma telas y mercería usadas (con su precio) y las compras.
- **Colecciones**, para agrupar proyectos como carpetas.

## Fuera de alcance

Compartir proyectos y comunidad (CO-39), tareas preestablecidas, IA (pasos sugeridos, CO-10), valor de tu hora y presupuesto, texto con formato en el diario (texto simple con saltos de línea), editar varios a la vez.

## Decisiones de diseño (mías, para que las revises)

1. **Para quién → personas simples desde ya.** Threadloop usa las personas de Medidas, pero Medidas todavía no existe. En lugar de un texto suelto que después habría que convertir, creo ahora una lista de **personas** (solo el nombre, y cuál eres tú). Se agregan desde el mismo formulario del proyecto. Cuando llegue Medidas (CO-35), esas personas ganan sus medidas sin migrar nada.
2. **Patrón como texto hasta que exista Patrones.** Cada patrón del proyecto es nombre + talle + ajustes (texto). Cuando llegue la biblioteca de patrones (CO-24), podrás vincularlo a uno de la biblioteca; el texto queda como respaldo.
3. **Cuánto queda se calcula, no se descuenta.** La tela guarda lo que compraste; lo que queda es *lo comprado menos lo usado en todos los proyectos*. Si borras un proyecto o corriges lo usado, lo que queda se corrige solo, y el server nunca tiene que escribir dos archivos a la vez. Lo mismo con la mercería que se cuenta en unidades o metros (no con el hilo de un carretel, que se sigue por «cuánto queda»). Cuando llegue el registro de metros (CO-42), lo usado en proyectos va a ser una de sus entradas.
4. **Si borras una tela o mercería usada en un proyecto**, el proyecto la sigue mostrando como «tela eliminada», con lo que anotaste.

## Entregas

Proyectos es grande: va en cuatro entregas, cada una se puede usar sola y se une a main al terminar.

| Entrega | Qué trae | Tickets |
|---|---|---|
| **1. Proyectos y espacio de trabajo** | Estados, datos, para quién (personas), fotos, lista con filtros, espacio de trabajo con patrón (texto), telas y mercería, lo usado y cuánto queda en Telas y Mercería, Inicio cuenta proyectos en curso | CO-30, CO-32 |
| **2. Tareas y compras** | Tareas y compras con check en cada proyecto (la compra puede apuntar a una tela o mercería y tener precio); la sección Tareas y compras con todas juntas, más ítems sueltos | CO-33, CO-37 |
| **3. Diario** | Entradas fechadas con texto y fotos, privadas o no | CO-31 |
| **4. Tiempo, costo y colecciones** | Tiempo con +15/+30 y estimados, costo calculado, colecciones | CO-34, CO-44 |

## Cómo está hecho (entrega 1)

- **Server:** dos colecciones nuevas con el almacén genérico: `proyectos.json` (`/api/projects`) y `personas.json` (`/api/people`). Las fotos de proyectos entran en la limpieza de fotos. Borrar una persona la quita de «para quién» en los proyectos (se hace en la web al borrar, con aviso; el server valida que los ids existan al guardar).
- **Modelo del proyecto:** `title`, `status`, `description`, `photos`, `startedAt`, `deadline`, `finishedAt` (AAAA-MM-DD o vacío), `tags`, `madeFor` (ids de personas), `patterns` (`{ name, size, notes }`, hasta 5), `fabrics` (`{ fabricId, use, usedMeters }`, hasta 20), `notions` (`{ notionId, usedAmount }`, hasta 40).
- **Persona:** `name`, `isMe`. Solo una puede ser «yo».
- **Web:** feature `projects` (tipos, estados, filtros, cálculo de lo usado y lo que queda, tarjeta, formulario, ficha con espacio de trabajo y un selector para elegir telas y mercería de tu inventario), feature `people` (selector con «agregar persona»). Telas y Mercería muestran «Quedan X de Y» y «Usada en».
- **Inicio:** suma «proyectos en curso».

## Enfoques considerados

- **A. Todo Proyectos de una vez:** una sola entrega enorme; tarda mucho en llegar a main y es difícil de revisar.
- **B. Por entregas (elegido):** cada entrega se puede usar sola; la primera ya resuelve lo central (qué hago, con qué, para quién, cuánto me queda).
- **C. Primero Telas v3 y Patrones, después Proyectos:** el orden «correcto» de dependencias, pero tú pediste Proyectos ahora; las decisiones 2 y 3 lo hacen posible sin rehacer nada después.

## A criterio de quien construye

Textos, colores de cada estado, cómo se ve el selector de telas, el orden exacto de la ficha.
