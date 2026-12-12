# Importar tela desde un link — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** pegar el link de una tela y completar el formulario de «Agregar tela».
**Architecture:** lector seguro + extractor puro en el server; dos endpoints; la web rellena el formulario y sube la foto por el camino de siempre.
**Tech Stack:** Node 24 (node:http, node:dns), React 19, Playwright.
**Spec:** docs/superpowers/specs/2026-12-12-importar-tela-design.md

## Global Constraints
- Sin APIs de IA. Sin dependencias nuevas.
- Las pruebas nunca usan la red real ni `data/`.
- Textos en español con tú. Solo Tailwind.
- `npm run check` antes de cada commit.

## Review Focus
- Un link a `localhost`, `127.0.0.1`, `192.168.x.x`, `[::1]`, un nombre que resuelve a una IP privada, o una redirección a una de ellas: se rechaza.
- Página sin datos de tela (solo `<title>`): devuelve al menos el nombre, nunca un error.
- Precio «32,80 €» o «1.234,50» en texto, y `32.8` en metadatos: 32.8 / 1234.5.
- Composición «95% Baumwolle, 5% Elasthan» → algodón 95, elastano 5; porcentajes que no suman 100 se dejan como vienen.
- Foto que no es JPG/PNG/WebP o pesa más de 5 MB: la tela se importa igual, sin foto, con un aviso.

### Task 1: Lector seguro
Files: create `apps/server/src/import/read-page.ts`, test `apps/server/test/read-page.test.ts`.
Produces: `isPublicAddress(ip: string): boolean`, `validateUrl(raw: unknown): URL`, `class ReadError extends Error { status: number }`, `readPage(url: string, opts: { accept: 'html' | 'image'; maxBytes: number }): Promise<{ url: string; type: string; body: Buffer }>`, `type PageReader = typeof readPage`.
- [ ] Test: privadas/públicas (`127.0.0.1`, `10.1.2.3`, `192.168.1.1`, `169.254.1.1`, `::1`, `::ffff:127.0.0.1`, `fd00::1` false; `8.8.8.8`, `2606:4700::1` true); `validateUrl` rechaza `ftp:`, `http://u:p@x.com`, `http://x.com:8080`, `http://localhost`, `http://a.local`, `http://127.0.0.1`, `not a url`; `readPage('http://localhost.test-ssrf.invalid')`… se cubre con `readPage` sobre un server local en 127.0.0.1 → ReadError (dirección privada).
- [ ] Ver fallar; implementar portando job-search-engine; ver pasar; commit.

### Task 2: Extractor
Files: create `apps/server/src/import/fabric-page.ts`, test `apps/server/test/fabric-page.test.ts`.
Produces: `type Imported = { name: string; color: string; store: string; storeUrl: string; price: number | null; imageUrl: string; type: string; composition: { fiber: string; percent: number }[]; widthCm: number | null; weight: 'light' | 'medium' | 'heavy' | null; gsm: number | null; care: string }`, `extractFabric(html: string, pageUrl: string): Imported`.
- [ ] Test con HTML de prueba estilo Komolka (og:, product:price, tabla th/td, «Zusammensetzung: 100% Seide», símbolos con title): name 'SE Mousseline apricot', price 32.8, imageUrl absoluta, type 'gasa', composition [{seda,100}], widthCm 140, weight 'light', color 'Naranja', store 'Komolka', care contiene 'No lavar' y '110 °C'.
- [ ] Test JSON-LD Product (Shopify-like, offers.price "12.50", image array) y texto en español «Ancho: 1,50 m», «Composición: 95% algodón 5% elastano», «180 g/m²» → widthCm 150, gsm 180, weight 'medium'.
- [ ] Test página solo con `<title>`: name del título, el resto vacío.
- [ ] Implementar; ver pasar; commit.

### Task 3: Endpoints
Files: modify `apps/server/src/api.ts`, `apps/server/src/server.ts` (opción `readPage` inyectable, por defecto el real); test `apps/server/test/import.test.ts`.
- [ ] Tests con lector falso: `POST /api/import/fabric` → 200 `{fabric, site:'komolka.at'}`; url vacía → 400; ReadError(422) del lector → 422 con su mensaje; `POST /api/import/image` → bytes con su Content-Type; tipo no imagen → 415.
- [ ] Implementar; check; commit.

### Task 4: Web
Files: `apps/web/src/features/fabrics/importFabric.ts` (api + `toPrefill(Imported)`), `FabricForm.tsx` (prop `prefill?: Partial<FabricInput>`), `pages/FabricNewPage.tsx`; test `importFabric.test.ts`.
- [ ] Test `toPrefill`: tipo desconocido queda como texto, care → `{value, source:'mine'}`, campos vacíos no pisan nada.
- [ ] Campo «Link de la tienda» + botón «Importar» (estado «Importando…»), aviso con el sitio, error visible; la foto se baja con `/api/import/image` y se sube con `uploadPhoto`; si falla, aviso «No se pudo traer la foto».
- [ ] check; commit.

### Task 5: E2E y cierre
Files: `apps/web-e2e/tests/fabrics-import.spec.ts` (con `page.route` para `/api/import/*`).
- [ ] Importar → campos completos → Guardar → la tela muestra seda 100%, 140 cm, precio. Error del server → mensaje y formulario vacío.
- [ ] Revisión propia, navegador con el link real de Komolka, borrar datos de prueba, CO-16 done.
