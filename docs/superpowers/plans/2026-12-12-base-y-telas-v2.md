# Base de la app y Telas v2 · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Estructura de app con seis secciones y modo oscuro, y Telas con fotos, tarjetas, filtros, orden, duplicar y archivar.

**Architecture:** El server suma un almacén de archivos (`DATA_DIR/files`) y campos nuevos en las telas, compatibles con lo ya guardado. La web suma un `Layout` con barra lateral / menú, tokens de tema con variante oscura por clase, y Telas v2 con funciones puras de filtro y orden.

**Tech Stack:** Node 24, React 19, React Router 7, Tailwind v4, `@fontsource-variable/figtree`, `lucide-react`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-12-base-y-telas-v2-design.md`

## Global Constraints

- Nada de la marca de Threadloop: ni nombre, logo, textos ni violeta.
- Textos en español, tratando de «tú».
- Fotos: máx. 8 por tela, máx. 5 MB por archivo, `image/jpeg|png|webp`; lado mayor 1600 px y miniatura de 400 px generadas en el navegador.
- Telas guardadas antes de esta entrega se leen sin errores (valores por defecto).
- `npm run check` y los e2e pasan al final.

## Review Focus

- `telas.json` de la versión anterior (sin `name`, `photos`, `weight`, `gsm`, `archived`) → se lee con defaults. (Task 1: `old records get defaults`.)
- Id de archivo con `../` o inventado → 404, nunca lee fuera de `files/`. (Task 1: `file ids cannot escape`.)
- Foto quitada de una tela o tela eliminada → el archivo se borra si ninguna otra tela lo usa. (Task 1: `unused photos are deleted`.)
- Filtros que dejan la lista vacía → mensaje «Ninguna tela coincide» con «Limpiar filtros». (Task 3: `filterFabrics` + e2e.)
- Foto enorme o en formato no soportado → mensaje claro, el resto del formulario no se pierde. (Task 4, revisado a mano.)

---

### Task 1: Server: archivos y campos nuevos

**Files:** Create `apps/server/src/files/store.ts`; Modify `fabrics/model.ts`, `fabrics/validate.ts`, `fabrics/store.ts`, `api.ts`, `server.ts`; Test `apps/server/test/files.test.ts`, `fabrics.test.ts`.

**Interfaces (produces):**
- `type Photo = { full: string; thumb: string }`; `Fabric` suma `name: string`, `photos: Photo[]`, `weight: 'light' | 'medium' | 'heavy' | null`, `gsm: number | null`, `archived: boolean`.
- Validación: name ≤80; photos ≤8, cada id `^[0-9a-f-]{36}\.(jpg|png|webp)$`; gsm `null` o 0 < n ≤ 1000; archived boolean (default false).
- `createFileStore(dir)` → `{ save(data: Buffer, type: string): Promise<string>; open(id): string | null /* ruta segura o null */; remove(id): Promise<void> }`.
- API: `POST /api/files` (cuerpo binario, Content-Type imagen permitida, ≤5 MB) → 201 `{ id }`; `GET /api/files/:id` → imagen con `Cache-Control: public, max-age=31536000, immutable`, 404 si no existe o id inválido. Tras `PUT` y `DELETE` de una tela, se borran los archivos que ya ninguna tela usa.

- [ ] Tests: `old records get defaults`, `saves and serves a photo`, `rejects wrong type (415) and too big (413)`, `file ids cannot escape`, `unused photos are deleted` (quitar foto en PUT y eliminar tela), `validates new fields`.
- [ ] Ver fallar → implementar → `npm run check` → commit.

### Task 2: Web: estructura, tema y secciones

**Files:** Modify `index.css`, `main.tsx`, `routes/router.tsx`, `components/Layout.tsx`; Create `components/preferences.ts` (+ test), `pages/ComingSoonPage.tsx`, `components/sections.ts`.

**Interfaces:** `SECTIONS: { path: string; label: string; icon: LucideIcon; soon?: string }[]` (Telas, Proyectos, Patrones, Mercería, Medidas, Compras). `usePreference<T>(key, initial)` con `localStorage` (try/catch). `applyTheme(mode: 'light'|'dark'|'system')` pone/quita `dark` en `<html>`.

- Tailwind: `@custom-variant dark (&:where(.dark, .dark *));` tokens `--color-brand` (verde azulado), `--color-surface`, neutros cálidos, fuente Figtree.
- Layout: ≥1024 px barra lateral con secciones; menos, barra superior con menú `<select>`/menú desplegable accesible para la sección y botón de modo.
- [ ] Test `preferences.test.ts` de `nextTheme` (light→dark→system→light) → implementar → check → commit.

### Task 3: Web: lista de telas v2

**Files:** Create `features/fabrics/filter.ts` (+ test), `features/fabrics/FabricCard.tsx`; Modify `pages/FabricsListPage.tsx`, `format.ts`, `types.ts`, `catalog.ts` (`WEIGHTS`).

**Interfaces:** `filterFabrics(fabrics, { query, type, fiber, ease, archived }): Fabric[]`, `sortFabrics(fabrics, 'recent'|'name'|'meters'): Fabric[]`, `mainFiber(f): string | null`, `fabricTitle` usa `name` si existe.
- [ ] Tests: búsqueda sin tildes, cada filtro, archivadas fuera por defecto y solo archivadas con la casilla, orden por nombre (con título calculado) y por metros (null al final) → implementar tarjetas lista/cuadrícula, etiqueta de metros, foto o bloque sin foto, «Limpiar filtros» → check → commit.

### Task 4: Web: fotos, ficha, duplicar y archivar

**Files:** Create `features/fabrics/photos.ts` (`resizeImage(file, maxSide, type): Promise<Blob>`, `uploadPhoto(file): Promise<Photo>`), `features/fabrics/PhotoPicker.tsx`, `features/fabrics/Gallery.tsx`; Modify `FabricForm.tsx`, `FabricDetailPage.tsx`, `api.ts`.
- Form: nombre, peso, gsm, fotos (agregar con `accept="image/*"` y `capture` opcional, quitar, «Usar como portada»).
- Ficha: galería; acciones Editar, Duplicar (crea copia sin fotos, nombre «… (copia)», va a su edición), Archivar/Desarchivar, Eliminar.
- [ ] check → prueba en navegador → commit.

### Task 5: E2E

- [ ] `fabrics.spec.ts`: cargar con nombre y foto (fixture PNG generado en el test), ver tarjeta con miniatura, cambiar a cuadrícula, filtrar por tipo, duplicar, archivar y verla con «Archivadas», modo oscuro aplica la clase `dark`, eliminar. Secciones «Próximamente» navegables. → commit.
