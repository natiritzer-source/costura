# Inventario de telas · primera versión · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Listar, cargar, ver, editar y eliminar telas, con sugerencias locales de facilidad, lavado, encogimiento e ideas.

**Architecture:** El server guarda las telas en un JSON (`DATA_DIR/telas.json`) y expone una API REST en `/api/fabrics`. La web (React Router + Tailwind) tiene cuatro pantallas y calcula las sugerencias en el navegador con una función pura sobre una tabla de tipos y fibras.

**Tech Stack:** Node 24 `node:http` + `node:test`, React 19, React Router 7, Tailwind v4, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-11-inventario-de-telas-design.md`

## Global Constraints

- Textos de la interfaz en español, tratando de «tú».
- Solo `type` es obligatorio.
- Una sugerencia que la usuaria no tocó se guarda con `source: 'suggested'`; si la cambió, `source: 'mine'`.
- Datos fuera de git: `data/` en `.gitignore`. Carpeta configurable con `DATA_DIR`.
- Sin dependencias nuevas.
- `npm run check` pasa al final de cada tarea.

## Review Focus

- `telas.json` inexistente o vacío → lista vacía, no error. (Task 1: `list() on a missing file returns []`.)
- Dos guardados seguidos rápidos no se pisan ni corrompen el archivo. (Task 1: `concurrent creates keep both`.)
- Cuerpo no JSON, demasiado grande o con números negativos → 400 con mensaje, nunca 500. (Task 1: `rejects invalid bodies`.)
- Tipo «Otro» con texto libre o composición vacía → sugerencias parciales sin romper. (Task 2: `unknown type and empty composition`.)
- Ficha o edición de un id que no existe → pantalla «Esta tela no existe» con link a Mis telas. (Task 3, revisado a mano.)

---

### Task 1: Server: store, validación y API de telas

**Files:**
- Create: `apps/server/src/fabrics/model.ts`, `apps/server/src/fabrics/validate.ts`, `apps/server/src/fabrics/store.ts`
- Modify: `apps/server/src/api.ts`, `apps/server/src/server.ts`, `apps/server/src/config.ts`, `.gitignore`, `.env.example`
- Test: `apps/server/test/fabrics.test.ts`

**Interfaces:**
- Produces:
  - `type Source = 'suggested' | 'mine'`, `type Ease = 'easy' | 'medium' | 'hard'`
  - `type Fabric = { id: string; type: string; composition: { fiber: string; percent: number }[]; color: string; store: string; storeUrl: string; meters: number | null; widthCm: number | null; notes: string; ease: { value: Ease; source: Source } | null; care: { value: string; source: Source } | null; shrinkage: { value: string; source: Source } | null; measuredShrinkage: number | null; createdAt: string; updatedAt: string }`
  - `type FabricInput = Omit<Fabric, 'id' | 'createdAt' | 'updatedAt'>`
  - `validateFabricInput(body: unknown): { ok: true; value: FabricInput } | { ok: false; error: string }`. Límites: type 1–60, color ≤60, store ≤120, storeUrl vacío o `http(s)://` ≤500, notes ≤2000, composición ≤8 filas (fiber 1–40, percent 0–100), meters y widthCm `null` o 0 < n ≤ 1000, measuredShrinkage `null` o 0 ≤ n ≤ 50, care/shrinkage value ≤300. Faltantes opcionales → `''`/`null`.
  - `createFabricStore(dir: string)` → `{ list(): Promise<Fabric[]>; get(id): Promise<Fabric | undefined>; create(input): Promise<Fabric>; update(id, input): Promise<Fabric | undefined>; remove(id): Promise<boolean> }`. Lista ordenada por `updatedAt` desc. Escrituras en serie (cadena de promesas), archivo temporal + `rename`.
  - `createServer({ webDir, dataDir })`; `Config.dataDir` (default `<workspace>/data`, env `DATA_DIR`).
  - API: `GET /api/fabrics` → `Fabric[]`; `POST` → 201 `Fabric`; `GET|PUT /api/fabrics/:id` → `Fabric` o 404; `DELETE` → 204 o 404. POST/PUT exigen `Content-Type: application/json`, cuerpo ≤64 KB; si no, 400/415 `{ error }`.

- [ ] **Step 1: Tests** en `fabrics.test.ts` con `DATA_DIR` temporal: `list() on a missing file returns []`; `create, get, update and remove a fabric` (id nuevo, `updatedAt` cambia, `remove` → true y luego `get` → undefined); `concurrent creates keep both` (`Promise.all` de 2 → `list().length === 2`); API `POST then GET /api/fabrics/:id`; `PUT unknown id is 404`; `DELETE returns 204`; `rejects invalid bodies` (no JSON → 400, `type: ''` → 400, `meters: -1` → 400, `storeUrl: 'javascript:x'` → 400, sin content-type → 415).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar los módulos y cablear rutas con parámetro en `api.ts` (`createApi({ fabrics })`).
- [ ] **Step 4:** `npm run check` → PASS.
- [ ] **Step 5:** Commit `Fabrics API with JSON store (CO-06)`.

### Task 2: Web: tabla de tipos/fibras y sugerencias

**Files:**
- Create: `apps/web/src/features/fabrics/types.ts` (copia de los tipos de Task 1), `catalog.ts`, `suggest.ts`, `format.ts`, `apps/web/tsconfig.test.json`
- Modify: `apps/web/tsconfig.app.json` (excluir `**/*.test.ts`), `apps/web/tsconfig.json`, `apps/web/project.json` (target `test`: `node --test "apps/web/src/**/*.test.ts"`)
- Test: `apps/web/src/features/fabrics/suggest.test.ts`, `format.test.ts`

**Interfaces:**
- Produces:
  - `FABRIC_TYPES: { id: string; label: string }[]` (popelina, lino, gabardina, denim, jersey, viscosa, gasa, satén, polar, lana, tul, otro) y `FIBERS: { id: string; label: string }[]` (algodón, lino, viscosa, poliéster, lana, seda, elastano, nylon, otra).
  - `suggest({ type, composition }): { ease: { value: Ease; reason: string } | null; care: string | null; shrinkage: string | null; ideas: string[] }`. Tejido decide la facilidad; fibra dominante (mayor %) decide lavado y encogimiento; elastano ≥3% sube la dificultad un nivel.
  - `fabricTitle(f): string` → `'Lino · azul marino'` (sin color: solo el tipo); `compositionText(c): string` → `'55% lino, 45% algodón'`; `sizeText(f): string` → `'2,5 m × 140 cm'` o `''`.
- [ ] **Step 1: Tests:** popelina 100% algodón → ease `easy`, shrinkage `'3–5%'`; gasa 100% poliéster → `hard`; jersey 95% algodón + 5% elastano → `hard` (medium +1); lino 100% lino → care menciona `'lino'`-apropiado (contiene `'30'`), ideas no vacías; `unknown type and empty composition` → ease `null`, care `null`, ideas `[]`; `fabricTitle`, `compositionText`, `sizeText` con los ejemplos de arriba.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `npm run check` PASS. **Step 5:** Commit `Local fabric suggestions (CO-06)`.

### Task 3: Web: pantallas

**Files:**
- Create: `apps/web/src/features/fabrics/api.ts`, `FabricForm.tsx`, `ConfirmDialog.tsx`; `apps/web/src/pages/FabricsListPage.tsx`, `FabricNewPage.tsx`, `FabricDetailPage.tsx`, `FabricEditPage.tsx`
- Modify: `apps/web/src/routes/router.tsx` (`/` → `Navigate` a `/telas`), borrar `HomePage.tsx` y `api/client.ts`
- **Interfaces:** Consumes Task 1 (API) y Task 2. `api.ts`: `listFabrics()`, `getFabric(id)` (404 → `null`), `createFabric(input)`, `updateFabric(id, input)`, `deleteFabric(id)`; errores → `Error` con mensaje en español.
- Comportamiento:
  - Lista: buscador filtra por tipo, color, composición, tienda y notas (sin tildes ni mayúsculas); estado vacío «Todavía no cargaste telas» + «Agregar tu primera tela»; sin resultados + «Limpiar búsqueda».
  - Form: los campos del spec; filas de composición con «Agregar fibra»/«Quitar»; aviso si no suma 100. Sección «Sugerencias» en vivo; cada campo sugerido con etiqueta «sugerido» hasta que se edita (pasa a «tuyo») y botón «Usar sugerencia» para volver. «Guardar tela» deshabilitado sin tipo; error de server visible.
  - Ficha: datos, sugerencias con etiqueta, ideas, encogimiento medido si existe; «Editar» y «Eliminar» → `ConfirmDialog` (`<dialog>` nativo) «¿Eliminar {fabricTitle}? No se puede deshacer.» con «Eliminar tela» / «Cancelar».
  - Id inexistente → «Esta tela no existe» + link a Mis telas.
- [ ] **Step 1:** Implementar. **Step 2:** `npm run check` PASS. **Step 3:** Commit `Fabric screens (CO-06)`.

### Task 4: E2E

**Files:** Modify `apps/web-e2e/playwright.config.ts` (`DATA_DIR` temporal por corrida); replace `tests/home.spec.ts` with `tests/fabrics.spec.ts`.
- [ ] **Step 1:** Test `add, edit and delete a fabric`: estado vacío → agregar Lino azul 100% lino 2,5 m → ve la sugerencia «sugerido» → guarda → aparece en la lista → buscar «azul» la encuentra → editar color a «verde» → eliminar con confirmación → estado vacío. Test `unknown route` sigue igual.
- [ ] **Step 2:** `npm run test:e2e` PASS (si Chromium está instalado; si no, queda para CI). **Step 3:** Commit `E2E for fabrics (CO-06)`.
