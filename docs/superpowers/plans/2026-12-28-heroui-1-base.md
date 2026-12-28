# HeroUI, parte 1: base — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Toda la app toma los colores, letras, botones y campos de la maqueta, con menú, confirmaciones y página de la contraseña nuevos.

**Architecture:** El tema vive en `index.css` como variables de HeroUI, y los nombres de color de Costura apuntan a ellas, así las páginas sin migrar ya cambian. `classes.ts` pasa a dar las clases de HeroUI, que funcionan en `<button>`, `<a>` e `<input>` comunes. Lo que necesita comportamiento (listas desplegables, diálogos) son componentes de React en `components/`.

**Tech Stack:** `@heroui/react` 3, Tailwind v4, React 19, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-28-diseno-heroui-design.md`. Las partes 2, 3 y 4 tienen su propio plan al llegar.

## Global Constraints

- HeroUI es la única librería de componentes. CSS solo en `src/index.css`.
- Los valores del tema son los de la tabla del diseño, sin cambios.
- Mismos textos, mismas funciones. Ninguna comprobación de los E2E se borra ni se afloja.
- Letra de los campos en el celular: 16 px o más.
- Los textos propios de HeroUI van en español.

## Review Focus

- Confirmar mientras se elimina: Escape no cierra. → Task 2.
- Abrir una confirmación: el foco empieza en «Cancelar» y vuelve al botón al cerrar. → Task 2.
- Una opción con valor vacío («Todas») se puede elegir. → `Select` la admite, Task 2.
- Botones largos en 375 px no desbordan la página. → Task 3.
- Menú del celular en una subpágina (`/telas/nueva`): marca Telas y permite ir a otra. → Task 2.

---

### Task 1: Tema y clases

**Files:** Modify `package.json`, `apps/web/src/index.css`, `apps/web/src/components/classes.ts`, `apps/web/src/App.tsx`, `apps/web-e2e/playwright.config.ts`, `apps/web-e2e/tests/app.spec.ts`

**Interfaces — Produces:** los mismos nombres de `classes.ts`; colores `blush` y `blush-ink`; letra `font-title`; `E2E_PORT` para correr grupos de E2E en paralelo.

- [x] Test E2E «the theme is violet on white»: en `/ajustes`, el fondo de `body` es blanco en claro y otro en oscuro, y el `h1` usa Bricolage. Falla.
- [x] Instalar y escribir el tema. Importar solo los estilos de HeroUI que se usan. `I18nProvider` en `es`.
- [x] `classes.ts` con las clases `button button--*` e `input` de HeroUI.
- [x] Pasa el test. Commit.

### Task 2: Lista, confirmación y menú

**Files:** Create `apps/web/src/components/Select.tsx`, `apps/web-e2e/tests/choose.ts`. Modify `ConfirmDialog.tsx`, `Layout.tsx`, `app.spec.ts`, `fabrics.spec.ts`

**Interfaces — Produces:**
- `Select<T extends string>({ label, value, options, onChange, className? })`, con `options: { value: T; label: string }[] | { group: string | null; options: … }[]`. Admite `''` como valor.
- `choose(scope: Page | Locator, label: string | RegExp, option: string)` para los E2E.
- `ConfirmDialog`: las mismas props de hoy y `role="dialog"`.

- [x] Tests E2E: el menú del celular en `/telas/nueva` muestra «Telas» y lleva a Lanas; la confirmación enfoca «Cancelar», cierra con Escape, devuelve el foco y no cierra con Escape mientras elimina. Fallan los del menú.
- [x] Implementar y correr. Commit.

### Task 3: Contraseña, ícono y revisión

**Files:** Modify `apps/server/src/auth.ts` (solo `<style>`), `apps/web/public/favicon.svg`

- [x] Colores del tema en la página de la contraseña, en claro y oscuro, con letra del sistema: sin sesión no se pueden pedir las letras de la app.
- [x] Todas las páginas en 375 y 1280 px, claro y oscuro: sin desborde lateral.
- [x] `npm run check` y E2E completos. Medir el peso contra la base: 185 KB de JS y 8 KB de CSS comprimidos.
- [x] Commit.
