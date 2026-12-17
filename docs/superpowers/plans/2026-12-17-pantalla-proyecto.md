# Una sola pantalla de proyecto (CO-87) — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** crear, ver y editar un proyecto en la misma pantalla, con las mismas secciones en el mismo orden; ver es de solo lectura, «Editar» abre la edición ahí mismo y nada va al server hasta «Guardar».

**Architecture:** una pantalla `ProjectScreen` guarda una copia local del proyecto (`draft`) y un `editing` sí/no. Las secciones de hoy ya cambian el proyecto con `save(cambio)`; en la pantalla nueva ese `save` cambia la copia local. Un contexto `Editing` les dice a los controles compartidos (campos, «Agregar…», «Quitar», subir…) si se muestran como campos o como texto, así no hay que pasar `editing` por cada componente. `Workspace.tsx` y `PrintWorkspace.tsx` se parten en una sección por archivo, en el orden nuevo.

**Tech Stack:** React 19 + TypeScript estricto + Vite + Tailwind v4 + react-router (data router: `useBlocker` disponible); server Node sin framework; tests con `node --test` (server), Vitest (funciones puras de la web) y Playwright (e2e).

**Spec:** `docs/superpowers/specs/2026-12-17-pantalla-proyecto-design.md`

## Global Constraints

- Orden de secciones: General · Link al proyecto · Patrones o STL · Telas o Filamentos · Mercería (solo costura y tejido) · Otros materiales (con el costo al final) · Tareas · Compras.
- General: nombre, tipo, estado, descripción, fotos, Para quién, fechas, etiquetas, colección.
- STL (solo 3D): modelos con sus archivos, Piezas e Impresión (impresora, ajustes, horas).
- Al ver no se cambia nada. Editar, Duplicar y Eliminar solo en un proyecto guardado y mientras se ve.
- Barra fija abajo mientras se edita: «Cancelar» y «Guardar» (proyecto nuevo: «Cancelar» y «Crear proyecto»), con «Cambios sin guardar» si hay cambios.
- Salir con cambios (link de la app, recargar, cerrar) pregunta antes.
- Lo que toca el inventario (pasar una compra al inventario, crear una persona) se guarda al momento, como hoy.
- El modelo existe dos veces (`apps/server/src/projects/model.ts` y `apps/web/src/features/projects/types.ts`): cambiar los dos juntos.
- Solo Tailwind, textos en español, sin APIs de IA. `npm run check` pasa antes de cada commit.
- Los tests usan carpetas temporales, nunca `data/`.
- Hacer commit solo de los archivos de cada tarea (`git commit -- <rutas>`): hay cambios de otra sesión en la carpeta que no van.

## Review Focus

1. Cambiar el tipo mientras se edita (costura → 3D → costura): lo cargado en telas no se pierde y vuelve a aparecer. Test en la tarea 5.
2. Guardar falla (server caído o validación): la edición sigue abierta con lo cargado y el error a la vista. Test en la tarea 5.
3. Cancelar después de quitar un patrón con documento: el patrón vuelve, con su documento. Test en la tarea 5.
4. Un nombre o link escrito sin «Agregar» al tocar Guardar en un proyecto ya guardado (no solo al crear) cuenta igual. Test en la tarea 5.
5. «Crear tela nueva» desde el selector de telas con cambios sin guardar: no se pierden sin aviso. Test en la tarea 5.

---

### Task 1: el proyecto tiene su propio link

**Files:**
- Modify: `apps/server/src/projects/model.ts`, `apps/server/src/projects/validate.ts`
- Modify: `apps/web/src/features/projects/types.ts`
- Test: `apps/server/test/projects.test.ts`

**Interfaces:**
- Produces: `Project.url: string` ('' si no hay), en server y web; `PROJECT_DEFAULTS.url = ''` en los dos.

- [ ] **Step 1: test que falla** en `projects.test.ts`, `test('a project keeps its own link', …)`: POST sin `url` → `p.url === ''`; PUT con `url: 'https://makerworld.com/es/models/123'` → se guarda; PUT con `url: 'javascript:alert(1)'` → 400.
- [ ] **Step 2:** `npm run test -w apps/server` (o `npx nx test server`) → falla.
- [ ] **Step 3:** agregar `url` al tipo y a `PROJECT_DEFAULTS` en los dos modelos; validar con `link(b.url, 'Link del proyecto')`, como `linked()`.
- [ ] **Step 4:** el test pasa; `npm run check` pasa.
- [ ] **Step 5:** commit «Projects: their own link».

### Task 2: el contexto Editing y los controles en solo lectura

**Files:**
- Create: `apps/web/src/features/projects/editing.ts`
- Modify: `RowInputs.tsx` (`SavedInput`, `Remove`), `LinkedTools.tsx` (`UploadButton`, `CoverButton`, `AdjustCover`, `EditButton`), `StashPicker.tsx` (default export), `ProjectLists.tsx` (`Check`, `AddLine`, selects), `apps/web/src/components/AddSection.tsx`

**Interfaces:**
- Produces: `export const EditingContext = createContext(true)`, `export const useEditing = () => useContext(EditingContext)` en `editing.ts`. El valor por defecto es `true`: Tareas y compras (`ShoppingPage`) y todo lo que no esté dentro de la pantalla sigue igual.
- Con `useEditing() === false`:
  - `SavedInput` muestra la etiqueta y el valor como texto (`whitespace-pre-line` si es `multiline`); vacío → «—».
  - `Remove`, `UploadButton`, `CoverButton`, `AdjustCover`, `EditButton`, `StashPicker`, `AddLine` → `null`.
  - `AddSection`: nunca muestra el botón «Agregar…» ni el formulario; si la lista está vacía muestra «Nada cargado» en vez del `hint`.
  - `Check` (tarea hecha) y los `<select>` de `ProjectLists` → `disabled`.
  - `useCovers` no busca miniaturas: si lo hiciera al ver, cambiaría la copia sin que nadie edite.

- [ ] **Step 1:** escribir `editing.ts` y los cambios de arriba. Sin tests propios: no hay tests de componentes en el repo; los cubre el e2e de la tarea 5.
- [ ] **Step 2:** `npm run check` y `npm run test:e2e` pasan sin cambios (el valor por defecto es `true`).
- [ ] **Step 3:** commit «Projects: read-only controls through an Editing context».

### Task 3: una sección por archivo, en el orden nuevo

**Files:**
- Create en `apps/web/src/features/projects/sections/`: `shared.tsx` (`Section`, `num`, `numberText`, `parseNumber`, `replace`, `amount`, `linkTools`), `PatternsSection.tsx`, `StlSection.tsx`, `FabricsSection.tsx`, `NotionsSection.tsx`, `FilamentsSection.tsx`, `OthersSection.tsx`
- Delete: `Workspace.tsx`, `PrintWorkspace.tsx` (su código se mueve, no se reescribe)
- Modify: `apps/web/src/pages/ProjectDetailPage.tsx` (usa las secciones nuevas hasta la tarea 4)

**Interfaces:**
- Todas reciben `SectionProps = { project: Project; projects: Project[]; busy: boolean; save: Save }` con `type Save = (change: (current: Project) => Partial<ProjectInput>) => void` (exportados desde `sections/shared.tsx`), más:
  - `FabricsSection` y `NotionsSection`: `fabrics: Fabric[]` / `notions: Notion[]`, y `createTo?: string` (si falta, el selector no ofrece «Crear … nueva»).
  - `FilamentsSection`: `filaments: Filament[]`.
  - `StlSection`: modelos (`ModelList`), Piezas e Impresión, en ese orden, como subsecciones de una sola tarjeta titulada «STL».
  - `OthersSection`: `cost: ReactNode` que se muestra al final. La pantalla le pasa el costo de materiales (costura y tejido, `materialsCost`) o el de filamento (3D, `filamentCost`), con los mismos textos de hoy.
- `OthersSection` es la misma para los dos tipos (hoy 3D no tiene «Otros materiales»: lo gana).

- [ ] **Step 1:** mover el código. En `ProjectDetailPage` renderizar, según `project.craft`: `PatternsSection` o `StlSection`, `FabricsSection` o `FilamentsSection`, `NotionsSection` solo si no es 3D, `OthersSection`.
- [ ] **Step 2:** `npm run check` y `npm run test:e2e` pasan (los e2e que miran el orden de secciones en 3D se ajustan a «STL»).
- [ ] **Step 3:** commit «Projects: one file per section, in the new order».

### Task 4: la pantalla del proyecto

**Files:**
- Create: `apps/web/src/features/projects/ProjectScreen.tsx`, `apps/web/src/features/projects/GeneralSection.tsx`, `apps/web/src/features/projects/draft.ts`
- Test: `apps/web/src/features/projects/draft.test.ts`
- Modify: `apps/web/src/pages/ProjectNewPage.tsx`, `ProjectDetailPage.tsx`, `ProjectEditPage.tsx` (los tres quedan como envoltorios de `ProjectScreen`)
- Delete: `apps/web/src/features/projects/ProjectForm.tsx`

**Interfaces:**
- `draft.ts` (funciones puras, con tests):
  - `emptyProject(): ProjectInput` — lo que hoy arma `ProjectForm` para uno nuevo (`craft: 'sewing'`, `status: 'idea'`, `printer: ''`).
  - `withTyped(p: ProjectInput, typed: { pattern: string; model: string }): ProjectInput` — suma el patrón (`newPattern`, si no es 3D y hay menos de 5) o el modelo (`newModel`, si es 3D y hay menos de `MAX_MODELS`) escrito sin «Agregar».
  - `readyToSave(p: ProjectInput, uploading: boolean): string | null` — «Ponle un título al proyecto.» si no hay título; «Espera a que terminen de subir los archivos.» si sube algo; si no, `null`.
  - `forSaving(p: ProjectInput): ProjectInput` — la impresora por defecto (`DEFAULT_PRINTER`) si es 3D y está vacía; título sin espacios al borde.
  - `isDirty(saved: ProjectInput, draft: ProjectInput, typed): boolean` — compara con `JSON.stringify` y cuenta lo escrito sin agregar.
- `ProjectScreen({ initial?: Project; startEditing: boolean })`:
  - estado: `saved` (lo del server), `draft`, `editing`, `typed`, `uploading`, `error`.
  - `save` de las secciones = `setDraft(d => ({ ...d, ...change(d) }))`.
  - Las secciones reciben `project = { ...draft, id: initial?.id ?? 'nuevo', createdAt: '', updatedAt: '' }` y la lista de proyectos con el guardado reemplazado por ese, así lo que queda de cada tela o bobina refleja la copia.
  - Las secciones de lo que toca el inventario siguen llamando al server como hoy (`PurchaseList` al pasar al inventario, `PeoplePicker.onAdd`).
  - Guardar: `readyToSave` → `createProject` o `updateProject` con `forSaving(withTyped(draft, typed))` → nuevo: `navigate('/proyectos/:id', { replace: true })`; guardado: `setSaved`, `setDraft`, `editing = false`. Si falla, sigue editando con el error arriba de la barra.
  - Cancelar: nuevo → `/proyectos`; guardado → `draft = saved`, `typed` vacío, `editing = false`.
  - `useBlocker(editing && isDirty(...))` con `ConfirmDialog` «¿Salir sin guardar?» («Salir» / «Seguir editando»), y `beforeunload` mientras haya cambios.
  - Cabecera: «Proyectos» (volver), el título (o «Nuevo proyecto»), y mientras se ve: Editar · Duplicar · Eliminar (lo de hoy; Duplicar abre la copia ya en edición).
  - `<EditingContext value={editing}>` envuelve todas las secciones.
  - Orden: `GeneralSection`, Link al proyecto (un `input` de link; al ver, el link con `SiteLink`), las secciones de la tarea 3, `TaskList`, `PurchaseList`.
  - `createTo` a Telas y Mercería solo si el proyecto está guardado y sin cambios.
- `GeneralSection({ value: ProjectInput; onChange: (c: Partial<ProjectInput>) => void; onUploading: (b: boolean) => void })`: al editar, los campos de hoy de `ProjectForm` (título, tipo, estado, descripción, fotos con `PhotoPicker`, Para quién, fechas, etiquetas, colección); al ver, lo de hoy de `ProjectDetailPage` (estado como chip, `Gallery`, la lista «Para quién / fechas / etiquetas / descripción», la colección como texto).
- Rutas: `/proyectos/nuevo` → `startEditing`; `/proyectos/:id` → ver; `/proyectos/:id/editar` → `startEditing`.

- [ ] **Step 1: tests que fallan** en `draft.test.ts`: `withTyped` suma el patrón en costura y no en 3D (y al revés con el modelo); `readyToSave` da los dos mensajes exactos; `forSaving` pone `'Bambu Lab X1'` solo en 3D vacío; `isDirty` es `false` recién abierto y `true` con algo escrito sin agregar.
- [ ] **Step 2:** `npx nx test web` → fallan.
- [ ] **Step 3:** escribir `draft.ts`; los tests pasan.
- [ ] **Step 4:** escribir `GeneralSection`, `ProjectScreen` y los envoltorios; borrar `ProjectForm`.
- [ ] **Step 5:** `npm run check` pasa.
- [ ] **Step 6:** commit «Projects: one screen to create, see and edit».

### Task 5: pruebas de punta a punta y cierre

**Files:**
- Create: `apps/web-e2e/tests/project-screen.spec.ts`
- Modify: `apps/web-e2e/tests/projects.spec.ts`, `tareas.spec.ts`, `patterns.spec.ts`, `adding.spec.ts` (lo que usa el guardado al instante pasa por Editar y Guardar)
- Modify: `tickets/tickets.js` (CO-87 a `done`, `updated`)

**Tests nuevos en `project-screen.spec.ts`** (cada uno borra lo que crea):
- `a sewing project is made in one go`: en `/proyectos/nuevo`, las secciones aparecen en el orden General, Link al proyecto, Patrones, Telas, Mercería, Otros materiales, Tareas, Compras (comparar el `y` de cada región); cargar título, link, un patrón, una tela por comprar, una mercería, otro material y una tarea; «Crear proyecto» → la página muestra todo y no hay campos (`getByRole('textbox')` en `main` cuenta 0).
- `a 3D project is made in one go`: lo mismo con STL (un modelo, una pieza, la impresora por defecto), Filamentos, Otros materiales; no hay región «Mercería».
- `edit, cancel and save`: Editar → cambiar el título y quitar el patrón con documento → Cancelar → vuelven título y patrón con su documento; Editar → cambiar el estado y marcar una tarea → Guardar → recargar y siguen.
- `typed but not added counts when saving an existing project` (Review Focus 4).
- `switching the kind keeps what was loaded` (Review Focus 1).
- `a failed save keeps the edition open`: `page.route('**/api/projects/*', r => r.fulfill({ status: 500, json: { error: 'Falla' } }))` al tocar Guardar → se ve «Falla», sigue la barra y lo cargado (Review Focus 2).
- `leaving with changes asks first`: cambiar el título, tocar «Telas» en el menú → «¿Salir sin guardar?» → «Seguir editando» se queda; «Salir» va a Telas y el cambio no se guardó. Con cambios, el selector de telas no ofrece «Crear tela nueva» (Review Focus 5).
- `/proyectos/:id/editar opens the screen editing`.

- [ ] **Step 1:** escribir los tests; correr `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run test:e2e` → pasan los 8 nuevos y los de siempre (adaptados).
- [ ] **Step 2:** mirar en el navegador un proyecto de costura y uno 3D, al ver y al editar, en escritorio y en 375 px de ancho.
- [ ] **Step 3:** CO-87 a `done` con `updated: '2026-12-17'` (o la fecha del día) solo si se cumplen todos sus criterios.
- [ ] **Step 4:** commit «CO-87 done».
