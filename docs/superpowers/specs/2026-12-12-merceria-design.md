# Mercería — diseño

Aprobado en la conversación del 2026-12-12 («dale»), después de revisar Threadloop completo. Ticket CO-23 (y CO-17, que se hace junto).

## Para qué

Saber qué cierres, botones, hilos, elásticos y demás tienes antes de comprar, igual que con las telas. Threadloop lo resuelve con categorías que piden cada una sus propios datos: un botón se cuenta en unidades y se mide en mm; un elástico se mide en metros y ancho; un hilo suelto se sigue por qué tan lleno está el carretel.

## Objetivos

- Sección **Mercería** en el menú, justo debajo de Telas.
- 9 categorías, como Threadloop: botón, cierre, elástico, herrajes, hilo, cinta o bies, ballena, hombreras y soportes, etiqueta o parche. Las agujas no: son herramientas.
- El formulario empieza por la categoría y muestra solo sus datos.
- Datos comunes a todas: nombre (opcional), color, precio, fecha de compra, dónde lo compraste (y link), **dónde lo guardas**, **etiquetas**, notas, hasta 8 fotos, archivada.
- Lista igual a la de telas: tarjetas con foto y cantidad, buscador, filtros (categoría, dónde lo guardas, etiqueta), orden, lista o cuadrícula, archivadas.
- Ficha con galería, datos, y Editar · Duplicar · Archivar · Eliminar.
- **−/+** en la ficha (propio, no está en Threadloop): cambia la cantidad sin abrir el formulario.
- CO-17: telas ganan precio, fecha de compra, dónde la guardas y etiquetas, con los mismos filtros. «Dónde lo guardas» y las etiquetas se sugieren a partir de lo que ya usaste en las dos secciones.

## Fuera de alcance

Sugerencias automáticas de mercería, avisos de «queda poco», editar varias a la vez, unir mercería con proyectos (llega con Proyectos), pulgadas.

## Datos de cada categoría

Unidades: cantidad en unidades (u), largo de pieza en cm, largo continuo en metros, ancho/medida en mm.

| Categoría | Formato | Se mide por | Opciones (texto con sugerencias) |
|---|---|---|---|
| Botón | — | cantidad, diámetro (mm) | tipo, material |
| Cierre | terminado | cantidad, largo (cm) | tipo, tirador, material del diente, ancho del diente |
| Cierre | por metro | metros | material del diente, ancho del diente |
| Elástico | — | metros, ancho (mm) | tipo |
| Herrajes | — | cantidad, medida (mm) | tipo |
| Hilo | un carretel | qué tan lleno: lleno, más de la mitad, la mitad, poco, vacío | metros del carretel, tipo, número de color |
| Hilo | varios | cantidad de carreteles | metros por carretel, tipo, número de color |
| Cinta o bies | — | metros, ancho (mm) | tipo |
| Ballena | por piezas | cantidad, largo (cm), ancho (mm) | tipo |
| Ballena | por metro | metros, ancho (mm) | tipo |
| Hombreras y soportes | — | cantidad (unidades o pares) | tipo, talle |
| Etiqueta o parche | — | cantidad, largo (mm), ancho (mm) | tipo, forma |

El formato se elige al cargar y se puede cambiar al editar (Threadloop no deja; aquí no hay motivo para impedirlo: los campos que ya no aplican se vacían al guardar).

−/+ según lo que mide: cantidad ±1; metros ±0,5; carretel único sube o baja un nivel de lleno. Nunca baja de 0 ni de «vacío».

## Cómo está hecho

- **Server:** un almacén genérico de colecciones (el de telas, generalizado) guarda `merceria.json` con la misma escritura atómica. `/api/notions` y `/api/notions/:id` con las mismas reglas que telas. `/api/meta` devuelve los «dónde lo guardas» y etiquetas ya usados en telas y mercería. Las fotos se borran solo si ninguna tela ni mercería las usa.
- **Modelo:** `category`, `format` (o null), `quantity`, `length`, `meters`, `width`, `fullness`, `details` (mapa de textos: tipo, material, etc.), y los campos comunes. El catálogo de categorías (etiquetas, campos, unidades, sugerencias) vive en la web; el server valida rangos y que el formato corresponda a la categoría.
- **Web:** el selector de fotos, la galería, la tarjeta y el bloque de datos comunes pasan a ser compartidos. Mercería tiene su catálogo, formato del título y la cantidad, filtros y páginas, como telas.
- El título sin nombre es «Categoría tipo · color», por ejemplo «Cierre invisible · negro».

## Enfoques considerados

1. **Un formulario fijo** con cantidad + unidad para todo (mi primera propuesta): más simple, pero no distingue un cierre de 20 cm de 20 cierres, ni sigue un carretel. Descartado al revisar Threadloop.
2. **Categorías con sus campos, descritas en un catálogo** (elegido): un solo modelo con campos de medida comunes y un catálogo que dice cuáles muestra cada categoría. Agregar una categoría es tocar el catálogo.
3. **Un modelo por categoría**: más estricto, pero 9 formularios y 9 validaciones para lo mismo.

## Lo que queda a criterio de quien construye

Textos de ayuda, sugerencias de cada opción, orden exacto de los campos, cómo se ven las tarjetas sin foto.
