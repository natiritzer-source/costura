# HeroUI, partes 2 a 4: pantallas — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Todas las pantallas quedan como la maqueta aprobada y no queda ningún estilo viejo.

**Architecture:** `Select` recibe `<option>` y `<optgroup>` como hijos, igual que la lista nativa, así cada pantalla cambia de lista sin cambiar su lógica. Los selectores de dos o tres opciones comparten `Segmented`. Casillas y botones de radio siguen siendo nativos, con el aspecto de HeroUI desde `index.css`.

**Tech Stack:** `@heroui/react` 3, Tailwind v4, React 19, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-28-diseno-heroui-design.md`. Sigue a `2026-12-28-heroui-1-base.md` y conserva sus Global Constraints.

## Review Focus

- El nombre de cada lista para lectores de pantalla es el de su etiqueta visible. → los E2E las buscan por etiqueta.
- Un valor guardado que ya no está entre las opciones no rompe la página. → Task 1.
- Las listas que son una acción («Convertir en retazo», «Usar tareas preestablecidas») vuelven a quedar vacías. → E2E de stock y tareas.
- Listas largas en el celular: se desplazan y no se salen de la pantalla. → Task 4.
- «Retazo» se distingue también por el texto, no solo por el rosa. → Task 2.

---

### Task 1: Listas desplegables

**Interfaces — Produces:** `Select({ id, value, onChange(value: string), children, className?, disabled?, autoFocus? })`, con nombre tomado del elemento `${id}-label`, o `label` si no hay etiqueta en la página. `choose(locator, value | { label })` en los E2E, donde `value` es el mismo código que usaba `selectOption`.

- [x] Cambiar los E2E de `selectOption` a `choose`. Fallan.
- [x] Convertir las 47 listas y correr los E2E. Commit.

### Task 2: Tarjetas, filtros y selectores

**Interfaces — Produces:** `Segmented({ label, value, options, onChange })`; `filterBar` y `filter` en `classes.ts`; utilidades `pinked` y `pinked-left`; `ItemCard` acepta `scrap?: boolean`.

- [x] Tarjetas como la maqueta: zigzag en la foto, metros al pie, «Retazo» en rosa. Filtros en dos columnas en el celular. Commit.

### Task 3: Fichas, formularios, proyecto, compras, Inicio y Ajustes

- [x] Casillas, radios, avisos, etiquetas, fotos, editor de fotos y tarjetas de opción con las formas nuevas. Commit.

### Task 4: Cierre

- [x] Sin `<select>` ni estilos viejos. Borrar de `index.css` lo que ya no se usa.
- [x] Páginas en 375 y 1280 px, claro y oscuro, con listas abiertas. Check y E2E. Commit y ticket.
