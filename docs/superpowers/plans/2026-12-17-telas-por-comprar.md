# Telas por comprar en la lista de deseos (CO-91) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una tela por comprar agregada a un proyecto vive en la lista de deseos de Telas, vinculada al proyecto con los metros que necesita, y pasa al stock al comprarla sin cargarla de nuevo.

**Architecture:** Sin cambios de modelo: una tela de la lista de deseos es un `Fabric` con `wish: true` (CO-43), con `storeUrl`, `store` y `price` (por metro). La fila del proyecto es un `ProjectFabric` con `fabricId` apuntando a ella. La lógica pura va en `lists.ts` (tested con `node:test`); la UI en `FabricsSection.tsx`, `ProjectLists.tsx` y `FabricDetailPage.tsx`. «La compré» reutiliza `toStock` (`apps/web/src/features/shopping/toStock.ts`), que ya saca una tela de la lista de deseos y le pone los metros.

**Tech Stack:** React 19 + TypeScript estricto + Tailwind v4 (`apps/web`), tests unitarios `node:test`, e2e Playwright (`apps/web-e2e`).

**Spec:** `docs/superpowers/specs/2026-12-17-telas-por-comprar-design.md`

**Antes de empezar:** CO-87 tiene que estar cerrado (toca los mismos archivos). Releer `FabricsSection.tsx`, `StashPicker.tsx`, `ProjectScreen.tsx` y `lists.ts` tal como quedaron: los nombres de este plan son los del 2026-12-17. Pasar CO-91 a `doing` en `tickets/tickets.js`.

## Global Constraints

- Conversación y textos de la interfaz en español; etiquetas exactas: «por comprar», «La compré», «Metros que compraste».
- Solo Tailwind; nada de CSS nuevo ni librerías de componentes.
- Sin cambios en `apps/server/src/fabrics/model.ts` ni `apps/web/src/features/fabrics/types.ts` (si hiciera falta un campo, cambiar los dos juntos).
- Una tela con `wish: true` nunca aporta metros a «quedan», a `fabricLeft` ni a «Te faltan».
- Las filas viejas por comprar (`fabricId: null`, con `wanted`) siguen funcionando igual, incluido «Vincular a una tela tuya».
- Los tests usan carpetas temporales, nunca `data/`. `npm run check` pasa antes de cada commit.
- Sin APIs de IA.

## Review Focus

1. **Cancelar la edición del proyecto después de «Agregar por comprar».** La tela ya quedó creada en la lista de deseos (se crea al agregarla, no al guardar). Es lo esperado: queda en Telas → Lista de deseos. El e2e del Task 3 lo verifica.
2. **Una tela de la lista de deseos con `meters` cargado** (posible desde el formulario completo). No cuenta como stock: test en Task 1 (`fabricLeft` da `null` con `wish: true` y `meters: 3`).
3. **La misma tela por comprar en dos proyectos.** Cada proyecto propone su propia compra con sus metros, y «La compré» desde un proyecto marca solo las compras de esa tela que no estaban hechas: test en Task 1 (`markBought`).
4. **Link pegado sin `https://` o texto que no es un link.** `splitLink` lo trata como nombre: la tela se crea con ese nombre y `storeUrl: ''`. Test en Task 1 (`wishFabric`).
5. **Tela por comprar sin «Necesito (m)».** La fila muestra «Por comprar» sin metros, y la compra se propone con `meters: null`. Test en Task 1.

---

### Task 1: Lógica pura de telas por comprar

**Files:**
- Modify: `apps/web/src/features/projects/lists.ts`
- Test: `apps/web/src/features/projects/lists.test.ts`

**Interfaces:**
- Produces:
  - `fabricLeft(f: Fabric, projects: Using[]): number | null` — ahora devuelve `null` si `f.wish`.
  - `wishFabric(typed: string): FabricInput` — tela de la lista de deseos desde un nombre o un link: `quickFabric({ name, type: '', meters: null, widthCm: null, wish: true })` más `storeUrl: url` y `store: hostname sin «www.»` (ambos `''` si no es link). Usa `splitLink` de `./types.ts`.
  - `toBuyMeters(row: Pick<ProjectFabric, 'neededMeters' | 'usedMeters'>): number | null` — `null` si `neededMeters` es `null`; si no, `max(0, needed - used)` redondeado a 2 decimales.
  - `markBought(purchases: Purchase[], fabricId: string): Purchase[]` — pone `done: true` en las compras con `kind: 'fabric'` e `itemId === fabricId`; las demás quedan iguales (misma referencia si nada cambia).
  - `missingPurchases(...)` — para una fila cuyo `fabricId` es una tela con `wish: true`, propone `newPurchase({ text: fabricTitle(f), kind: 'fabric', itemId: f.id, meters: toBuyMeters(row), price: f.price })`.

- [ ] **Step 1: Escribir los tests que fallan** en `lists.test.ts` (usar el helper `fabric()` que ya existe):
  - `test('a wish-list fabric is not stock')`: `fabricLeft(fabric({ wish: true, meters: 3 }), [])` es `null`.
  - `test('a wish-list fabric in a project becomes a purchase with its price')`: proyecto con `fabricRow({ fabricId: 'f1', neededMeters: 2.5, usedMeters: 0.5 })` y `fabric({ wish: true, meters: null, price: 12 })` → `missingPurchases` da `[['Lino · azul', 'fabric', 'f1', 2, 12]]` mapeando `[text, kind, itemId, meters, price]`; con esa compra ya en `purchases`, da `[]`.
  - `test('a wish-list fabric without needed meters is bought with no meters')`: misma tela, `neededMeters: null` → una compra con `meters: null`.
  - `test('wishFabric reads the shop from a link')`: `wishFabric('https://www.telas.com/gabardina-azul')` tiene `name: 'Gabardina azul'`, `storeUrl` igual al link, `store: 'telas.com'`, `wish: true`, `meters: null`. `wishFabric('Forro de seda')` tiene `name: 'Forro de seda'`, `storeUrl: ''`, `store: ''`.
  - `test('markBought checks only that fabric')`: compras `[{kind:'fabric', itemId:'f1', done:false}, {kind:'fabric', itemId:'f2', done:false}, {kind:'notion', itemId:'f1', done:false}]` (con `newPurchase`) → solo la primera queda `done: true`.

- [ ] **Step 2: Correr y ver que fallan**

Run: `node --test apps/web/src/features/projects/lists.test.ts`
Expected: FAIL (`wishFabric`, `toBuyMeters`, `markBought` no existen; la tela de deseos no se propone).

- [ ] **Step 3: Implementar** las funciones de Interfaces en `lists.ts`. En `missingPurchases`, el caso `f.wish` va antes del cálculo de `shortage` y hace `continue`. Usar `toBuyMeters` también en el caso de las filas viejas (`fabricId: null`) en lugar del cálculo inline.

- [ ] **Step 4: Correr y ver que pasan**

Run: `node --test apps/web/src/features/projects/lists.test.ts`
Expected: PASS, incluidos los tests que ya estaban.

- [ ] **Step 5: Commit**

```bash
npm run check
git add -- apps/web/src/features/projects/lists.ts apps/web/src/features/projects/lists.test.ts
git commit -m "Projects: wish-list fabrics as purchases, never as stock" -- apps/web/src/features/projects/lists.ts apps/web/src/features/projects/lists.test.ts
```

### Task 2: Sección Telas del proyecto

**Files:**
- Modify: `apps/web/src/features/projects/sections/FabricsSection.tsx`
- Modify: `apps/web/src/features/projects/ProjectScreen.tsx` (pasar la nueva prop)
- Test: `apps/web-e2e/tests/project-screen.spec.ts` (o un archivo nuevo `wish-fabrics.spec.ts` si ese ya es largo)

**Interfaces:**
- Consumes: `wishFabric`, `toBuyMeters`, `fabricLeft`, `markBought` (Task 1); `createFabric` (`../../fabrics/api.ts`); `toStock` (`../../shopping/toStock.ts`).
- Produces: nueva prop de `FabricsSection`: `onFabricSaved: (f: Fabric) => void`. `ProjectScreen` la implementa reemplazando o agregando la tela en `stash.fabrics` (por `id`).

Comportamiento:
- `fabricChoices` deja de excluir `f.wish`. Para una tela de deseos, `detail` empieza con `'por comprar'` y no muestra «quedan».
- `onWanted(typed)`: `const created = await createFabric(wishFabric(typed))`, luego `onFabricSaved(created)` y `save(cur => ({ fabrics: [...cur.fabrics, fabricRow({ fabricId: created.id, url: created.storeUrl })] }))`. El `url` en la fila hace que `useCovers` busque la foto de la página como hoy. Si `createFabric` falla, mostrar el error con el componente de error que ya usa la sección y no agregar la fila.
- El `fabricLeft` local se reemplaza por el de `lists.ts`.
- En la fila de una tela con `wish: true`: `Status` recibe `toBuy={toBuyMeters(row) ?? 0}` y `missing={null}`; se ve `SiteLink` con `fabric.storeUrl` cuando la fila no tiene `url`; y un botón «La compré» que abre un campo «Metros que compraste» (`inputMode="decimal"`, prellenado con `toBuyMeters(row)`) y un botón «Pasar a mis telas». Al confirmar: `await toStock({ text: fabricTitle(fabric), kind: 'fabric', itemId: fabric.id, meters, price: fabric.price }, fabrics)`, luego `onFabricSaved({ ...fabric, wish: false, meters })` y `save(cur => ({ purchases: markBought(cur.purchases, fabric.id) }))`.
- Las filas con `fabricId: null` no cambian.

- [ ] **Step 1: Escribir el e2e que falla** `test('a fabric to buy goes to the wish list and then to the stash')`:
  1. Crear un proyecto de costura, «Editar», en Telas «Agregar tela», escribir `https://www.telas.com/gabardina-azul` y elegir «Agregar por comprar».
  2. Escribir `2,5` en «Necesito (m)». Esperar el texto «Por comprar: 2,5 m» en la fila «Gabardina azul».
  3. Guardar (`saveProject`). Ir a `/telas`, marcar «Lista de deseos»: aparece «Gabardina azul».
  4. Volver al proyecto, «Editar», en la fila «La compré», dejar `2,5`, «Pasar a mis telas», guardar.
  5. En `/telas` (sin «Lista de deseos») aparece «Gabardina azul» con 2,5 m.
  Agregar `test('canceling keeps the fabric in the wish list')`: pasos 1, luego «Cancelar»; en `/telas` con «Lista de deseos» aparece la tela.

- [ ] **Step 2: Correr y ver que falla**

Run: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run test:e2e -- --grep "wish list"`
Expected: FAIL (la tela no aparece en la lista de deseos).

- [ ] **Step 3: Implementar** el comportamiento de arriba en `FabricsSection.tsx` y la prop en `ProjectScreen.tsx`.

- [ ] **Step 4: Correr y ver que pasa**

Run: el mismo comando del Step 2.
Expected: PASS. Correr también todos los e2e de proyectos (`--grep "project"`): las filas viejas por comprar siguen pasando.

- [ ] **Step 5: Commit**

```bash
npm run check
git commit -m "Projects: a fabric to buy goes to the wish list, and «La compré» moves it to the stash" -- apps/web/src/features/projects/sections/FabricsSection.tsx apps/web/src/features/projects/ProjectScreen.tsx apps/web-e2e/tests/<archivo del e2e>
```

### Task 3: Link en la lista de compras y «Ya la compré» en la tela

**Files:**
- Modify: `apps/web/src/features/projects/ProjectLists.tsx` (`PurchaseItem`)
- Modify: `apps/web/src/pages/FabricDetailPage.tsx`
- Test: el mismo archivo e2e del Task 2

**Interfaces:**
- Consumes: `markBought` (Task 1); `listProjects`, `updateProject`, `toInput` (ya importados en otras páginas); `projectsUsing` (`../features/projects/usage.ts`).

Comportamiento:
- `PurchaseItem`: si la compra es `kind: 'fabric'` y su `itemId` es una tela con `storeUrl`, se muestra el link a la tienda (`SiteLink` de `LinkedTools.tsx`). El costo ya lo calcula `purchaseCost` con `price × meters`. Esto se ve también en «Tareas y compras» (`ShoppingPage`), que usa el mismo componente.
- `FabricDetailPage`, botón «Ya la compré» que ya existe: además de `wish: false`, antes de navegar marca como compradas las compras de esa tela en cada proyecto que la usa: para cada `p` de `projectsUsing(fabric.id, 'fabric', projects)` cuyo `markBought(p.purchases, fabric.id)` cambió, `updateProject(p.id, { ...toInput(p), purchases: next })`. Sigue abriendo el formulario de la tela para anotar los metros, como hoy.

- [ ] **Step 1: Escribir el e2e que falla** `test('the shopping list shows the shop link of a wish-list fabric')`: proyecto con una tela por comprar desde `https://www.telas.com/gabardina-azul`, `2` m; en la tela (Editar) poner precio `10`; en el proyecto agregar las compras propuestas. La compra muestra un link a `telas.com` y el costo «20». En la página de la tela, «Ya la compré»: al volver al proyecto, la compra está tachada.

- [ ] **Step 2: Correr y ver que falla**

Run: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run test:e2e -- --grep "shop link"`
Expected: FAIL (no hay link).

- [ ] **Step 3: Implementar** los dos cambios.

- [ ] **Step 4: Correr y ver que pasa**

Run: el mismo comando, y después todo `npm run test:e2e`.
Expected: PASS.

- [ ] **Step 5: Cerrar el ticket y commit**

Pasar CO-91 a `done` en `tickets/tickets.js` (con `updated`) solo si se cumplen todos sus criterios.

```bash
npm run check
git commit -m "Shopping list: the shop link of a wish-list fabric, and «Ya la compré» checks its purchases" -- apps/web/src/features/projects/ProjectLists.tsx apps/web/src/pages/FabricDetailPage.tsx apps/web-e2e/tests/<archivo del e2e> tickets/tickets.js
```
