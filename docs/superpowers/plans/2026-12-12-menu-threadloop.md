# Menú y secciones como Threadloop — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** Menú agrupado, Inicio con resumen y ruleta, Ajustes con tema y exportar, secciones futuras corregidas.
**Spec:** docs/superpowers/specs/2026-12-12-menu-threadloop-design.md

## Global Constraints
Español con tú; solo Tailwind; el server sigue en 127.0.0.1; la exportación no incluye fotos.

## Review Focus
- Inicio sin datos: muestra la invitación a cargar, la ruleta deshabilitada.
- Ruleta con una sola tela: siempre esa; con archivadas: nunca una archivada.
- `/compras` viejo redirige a `/tareas`.
- Exportar sin datos: archivo válido con listas vacías.

### Task 1: Exportar (server)
`GET /api/export` → 200, `Content-Disposition: attachment; filename="costura-AAAA-MM-DD.json"`, cuerpo `{ app: 'costura', version: 1, exportedAt, fabrics, notions }`. Test en `apps/server/test/export.test.ts`.

### Task 2: Web
- `components/sections.ts`: grupos y secciones; `Layout` agrupado; router con `/`, `/tareas`, `/compras` → `/tareas`, `/estadisticas`, `/ajustes`.
- `features/home/home.ts`: `summary(fabrics, notions)`, `recent(fabrics, notions, n)`, `pick(items, random)` con tests.
- `pages/HomePage.tsx`, `pages/SettingsPage.tsx`; `usePreference` avisa a los demás hooks con la misma clave.

### Task 3: E2E
Inicio con resumen, recientes y ruleta; menú agrupado y en orden; `/compras` → `/tareas`; Ajustes cambia el tema y exportar descarga el archivo. Actualizar las pruebas que esperaban `/` → `/telas`.
