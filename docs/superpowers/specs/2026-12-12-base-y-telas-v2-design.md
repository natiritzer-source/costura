# Base de la app y Telas v2

Estado: borrador para aprobar · Épicas: BASE, T · Referencia: threadloop.app (estructura y funciones, no su marca ni su identidad visual)

## Para qué

Natasha quiere que Costura funcione como Threadloop: una app para organizar la costura, cómoda en el celular, con secciones para telas, proyectos, patrones, mercería, medidas y compras. Esta es la primera entrega: la estructura de la app y Telas rehecha al nuevo estilo, con fotos. Las demás secciones vienen después, de a una, cada una con su diseño.

## Objetivos

- Estructura de app en todas las pantallas: barra superior con el nombre, selector de sección, buscador, modo claro/oscuro.
- Las seis secciones existen desde ya; las que no están hechas muestran «Próximamente» con lo que van a hacer.
- Telas se ve como un inventario visual: tarjetas con foto, nombre, datos clave y los metros en una etiqueta.
- Fotos de telas desde la computadora o la cámara del celular.
- Ver en lista o cuadrícula, filtrar, ordenar, duplicar y archivar.
- Se mantienen las sugerencias para principiante de la primera versión.

## Fuera de esta entrega

- Las otras secciones funcionando (cada una en su entrega).
- Metros que quedan descontando proyectos (llega con Proyectos) y «usada en N proyectos».
- Importar desde un link, estadísticas, IA.
- Acceso desde el celular fuera de casa (CO-22).

## Anti-objetivos

- Copiar la marca de Threadloop: ni nombre, ni logo, ni textos, ni su violeta. Costura tiene identidad propia.
- Que la foto sea obligatoria: una tela sin foto se ve bien (muestra un bloque del color/tipo).
- Fotos pesadas: una foto del celular no puede volver lenta la lista.

## Pantallas

### Estructura (todas las pantallas)

```
Celular                                   Computadora
┌──────────────────────────────┐          ┌──────────┬──────────────────────────┐
│ ✂ Costura   [Telas ▾]  ☀  │          │ ✂ Costura│ Telas            ☀       │
├──────────────────────────────┤          │          │                          │
│ (contenido de la sección)    │          │ Telas    │ (contenido)              │
│                              │          │ Proyectos│                          │
└──────────────────────────────┘          │ Patrones │                          │
                                          │ Mercería │                          │
                                          │ Medidas  │                          │
                                          │ Compras  │                          │
                                          └──────────┴──────────────────────────┘
```

- Celular: el selector de sección es un menú desplegable en la barra.
- Computadora (≥ 1024 px): barra lateral fija con las secciones.
- Modo: claro, oscuro o el del sistema; se recuerda en el navegador.

### Telas

```
Telas                                       [+ Agregar]
[🔍 Buscar en telas                  ]
[Tipo ▾] [Fibra ▾] [Facilidad ▾] [Archivadas]   Orden: Recientes ▾   [▤ lista | ▦ cuadrícula]
┌───────────────────────────┬──────────┐
│ Viscosa de lunares        │  (foto)  │
│ Viscosa / rayón            │     4 m  │
│ 100% viscosa               │          │
│ 4 m × 145 cm · Liviana     │          │
└───────────────────────────┴──────────┘
```

- **Tarjeta:** nombre (o «Tipo · color» si no tiene), tipo, composición, tamaño y peso; foto a la derecha en lista, arriba en cuadrícula; etiqueta con los metros sobre la foto.
- **Filtros:** tipo, fibra principal, facilidad; casilla «Archivadas». **Orden:** recientes, nombre, más metros.
- **Ficha:** galería de fotos (la primera es la portada), datos, «Para trabajarla» (sugerencias), y acciones Editar, Duplicar, Archivar/Desarchivar, Eliminar.
- **Formulario:** se suman nombre, fotos (agregar, quitar, elegir portada) y peso (liviana / media / pesada, y gramos por m² opcional).

## Cómo se arma

- **Identidad propia:** acento verde azulado profundo, neutros cálidos; tipografía Figtree autoalojada (`@fontsource-variable/figtree`). Tokens en `index.css` (`@theme`), con variante oscura (`dark:` de Tailwind por clase en `<html>`).
- **Fotos:** el navegador las achica antes de subir (lado mayor 1600 px, WebP o JPEG, ~80% de calidad) y genera una miniatura de 400 px. El server las guarda en `DATA_DIR/files/` con un id aleatorio: `POST /api/files` (cuerpo binario, `image/jpeg|png|webp`, máx. 5 MB) → `{ id }`; `GET /api/files/:id`; las que ninguna tela usa se borran al eliminar o editar la tela.
- **Modelo de tela:** se suman `name`, `photos: string[]` (ids, la primera es portada; máx. 8), `weight: 'light' | 'medium' | 'heavy' | null`, `gsm: number | null`, `archived: boolean`. Las telas guardadas antes se leen con valores por defecto.
- **Duplicar:** copia todo menos el id y las fotos (las fotos no se comparten entre telas). Nombre «… (copia)».
- **Rutas:** `/telas`, `/proyectos`, `/patrones`, `/merceria`, `/medidas`, `/compras`.
- **Preferencias de vista** (lista/cuadrícula, modo, orden) en `localStorage`.
- **Tests:** API de archivos y de telas (campos nuevos, archivado, duplicar, limpieza de fotos); filtros y orden; e2e: cargar tela con foto, cuadrícula, archivar, duplicar, modo oscuro.

## Decisiones que tomé yo (revisar)

1. El nombre de cada tela es opcional; sin nombre se muestra «Tipo · color».
2. Acento verde azulado y tipografía Figtree, para que no se parezca a la marca de Threadloop.
3. Peso como liviana/media/pesada, con gramos opcionales (la etiqueta de la tienda rara vez los trae).
4. En la computadora, barra lateral; en el celular, menú desplegable.
5. Al duplicar no se copian las fotos.

## Lo que queda al constructor

Textos exactos, iconos (lucide-react), el tono exacto de los colores, y la estructura de componentes.
