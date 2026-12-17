# Una sola pantalla de proyecto (CO-87)

Pedido del 2026-12-17. Aprobado el 2026-12-17, con el botón Editar.

## Para qué
Cargar un proyecto de una sola vez, con todo lo que lleva, y verlo siempre igual:
al crearlo, al editarlo y al mirarlo. Hoy «Nuevo proyecto» es un formulario corto y
lo demás (telas, mercería, modelos, piezas, tareas, compras) se agrega después,
entrando al proyecto. Eso es lo que no quiere.

## Objetivos
- Una pantalla, las mismas secciones y en el mismo orden para crear, editar y ver.
- Todo se puede cargar antes de crear el proyecto.
- Los cambios se confirman con **Guardar** (elegido por la usuaria): se puede
  salir sin que quede nada.

## Fuera de alcance
- El botón «Analizar» del link: es CO-88, va después.
- Lanas en los proyectos (CO-54): tejido sigue usando Telas y Mercería, como hoy.
- Pestañas, menú ⋮ y el estilo de Threadloop de CO-49: esta pantalla lo reemplaza.

## Lo que sería un fracaso
- Que haya que crear el proyecto y entrar de nuevo para completarlo.
- Que la página del proyecto y la de edición se vean distintas.
- Perder lo cargado sin aviso.

## Approaches
- **Elegido: botón Guardar.** La pantalla trabaja sobre una copia del proyecto en
  el navegador; nada va al server hasta «Guardar» (o «Crear proyecto»). Se puede
  descartar. Costo: más trabajo, y marcar una tarea o una pieza también pide
  Guardar.
- Descartado: se guarda solo. El proyecto se crearía al escribir el nombre y cada
  cambio se guardaría al instante (como hoy la página del proyecto). Más simple,
  pero no deja arrepentirse; la usuaria eligió Guardar.
- Cómo se construye (decisión mía): las secciones de hoy (Workspace,
  PrintWorkspace, ModelList, PatternList, TaskList, PurchaseList) ya reciben una
  función `save(cambio)`. En la pantalla nueva esa función cambia la copia local en
  vez de llamar al server. Así se reusan casi enteras, sin un formulario aparte.

## La pantalla
Rutas: `/proyectos/nuevo` y `/proyectos/:id` muestran la misma pantalla.
`/proyectos/:id/editar` es la misma pantalla con la edición abierta (los links
viejos siguen andando).

**Ver y editar** (pedido de la usuaria): un proyecto guardado se abre para ver, con
las mismas secciones y en el mismo orden. El botón **Editar** abre la edición en
esa misma pantalla, sin cambiar de página ni de forma: los campos se vuelven
editables y aparecen «Agregar…» y la barra de abajo. Guardar o Cancelar vuelven a
ver. Un proyecto nuevo abre directamente en edición.

```
Nuevo proyecto                  (en uno guardado: Editar · Duplicar · Eliminar)
┌ General ─────────────────────────────────────────────────┐
│ Nombre            Tipo: Costura · Tejido · Impresión 3D  │
│ Estado            Descripción          Fotos             │
│ Para quién · Empezaste · Fecha límite · Terminaste       │
│ Etiquetas · Colección                                    │
└──────────────────────────────────────────────────────────┘
┌ Link al proyecto ────────────────────────────────────────┐
│ [ https://…                         ]  (Analizar: CO-88) │
└──────────────────────────────────────────────────────────┘
┌ Patrones (costura, tejido)  |  STL (3D) ─────────────────┐
│ 3D: modelos con sus archivos, Piezas e Impresión         │
│     (impresora, ajustes, horas)                          │
└──────────────────────────────────────────────────────────┘
┌ Telas (costura, tejido)  |  Filamentos (3D) ─────────────┐
┌ Mercería (solo costura y tejido) ────────────────────────┐
┌ Otros materiales (igual en los dos) + Costo de materiales┐
┌ Tareas ──────────────────────────────────────────────────┐
┌ Compras ─────────────────────────────────────────────────┐

══ barra fija abajo, mientras se edita ════════════════════
  Editando · Cambios sin guardar   [Cancelar]  [Guardar]
  (proyecto nuevo: [Cancelar] [Crear proyecto])
```

## Reglas
- **General** suma lo que hoy está en el formulario y no estaba en la lista de la
  usuaria: Para quién, fechas, etiquetas y colección (decisión mía: son datos del
  proyecto, no materiales).
- **Link al proyecto** (decisión mía): un campo nuevo del proyecto, `url`, en los
  dos modelos (server y web). En CO-87 se guarda y se muestra como link; en CO-88
  «Analizar» lo usa para completar las secciones de abajo.
- **Piezas** solo existen en 3D y van dentro de la sección STL (decisión mía: en
  costura hoy no hay piezas).
- **Impresión** (impresora, ajustes, horas) va dentro de STL.
- **Costo de materiales** (o de filamento) va al final de Otros materiales.
- **Cambiar el tipo** de un proyecto cambia las secciones; lo cargado en las otras
  no se borra, queda guardado sin mostrarse (como hoy).
- **Guardar:** valida (nombre obligatorio, no hay archivos subiendo) y manda todo
  junto. Un nombre o link escrito sin «Agregar» cuenta igual, como en CO-85.
- **Cancelar** vuelve a lo guardado y a ver. En un proyecto nuevo vuelve a la
  lista.
- **Al ver** (decisión mía) nada se cambia: ni el estado, ni una tarea, ni una
  pieza. Todo pasa por Editar, así hay una sola forma de cambiar algo. Lo que se
  ve muestra los datos como texto, en el mismo lugar donde al editar está el campo.
- **Salir con cambios** (otro link de la app, recargar o cerrar la pestaña) pregunta
  antes de perderlos.
- **Lo que queda en el inventario** (metros, gramos) se calcula con la copia local,
  así ves el efecto antes de guardar.
- **Lo que toca el inventario** (pasar una compra a tus telas o filamentos, crear
  una persona desde «Para quién») se hace al momento, como hoy, porque es otra
  cosa la que se guarda; lo que cambia en el proyecto espera a Guardar.
- **Editar, Duplicar y Eliminar** solo en un proyecto guardado y mientras se ve;
  al editar se esconden.
- Lo guardado antes sigue igual; `url` vacío para los proyectos viejos.

## Para quien lo programe
- Componente nuevo de pantalla (p. ej. `ProjectScreen`, con `editing` sí o no)
  que reemplaza `ProjectForm` y el cuerpo de `ProjectDetailPage`; las tres páginas
  quedan como envoltorios. Cada sección recibe `editing`: sin él, no muestra
  campos ni botones de agregar o quitar.
- Las secciones que hoy deshabilitan botones con `busy` mientras guarda el server
  ya no lo necesitan salvo durante Guardar.
- Los archivos (documentos, STL, fotos) se siguen subiendo al elegirlos. Si se
  descarta, quedan sin usar en el server, como pasa hoy al cancelar un proyecto
  nuevo. Limpiarlos queda para otro ticket.
- Tests: e2e que crea un proyecto de costura y uno 3D con todo en una sola vez;
  ver sin poder cambiar; Editar, cambiar y Cancelar; Editar y Guardar; aviso al salir con cambios; los e2e de hoy que usan
  «Editar» o el guardado al instante se adaptan.
