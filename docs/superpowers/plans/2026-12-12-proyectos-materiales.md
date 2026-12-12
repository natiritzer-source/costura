# Proyectos 1b: materiales completos — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Las 7 mejoras de materiales del diseño. **Spec:** docs/superpowers/specs/2026-12-12-proyectos-materiales-design.md

## Global Constraints

- Modelo duplicado server/web; español con tú; solo Tailwind.
- Límites: `wanted` ≤120, `neededMeters` 0–1000 o null, `neededAmount` 0–100.000 o null, `others` ≤30 (`name` 1–120, `amount` ≤40, `price` ≥0 o null). Fila sin id ni `wanted` → 400.
- Tipos nuevos: `entretela` «Entretela», `forro` «Forro».

## Review Focus

- Proyecto guardado antes de este cambio: se abre y se guarda sin error.
- Opción con lo usado anotado: no entra en costo ni faltante.
- Tela sin metros cargados: sin «Te faltan» ni «Quedan».
- Vincular una fila por comprar a una tela que ya está en el proyecto: no se ofrece.
- Crear tela desde el proyecto y cancelar: vuelve al proyecto sin agregar nada.

### Task 1: Server
`projects/{model,validate,store}.ts`, `store/collection.ts` (función `upgrade` opcional al leer), `test/projects.test.ts`. Tests: filas nuevas, fila sin id ni wanted → 400, others, proyecto viejo se lee con valores por defecto. Commit.

### Task 2: Web — cálculos
`features/projects/{types,usage}.ts` + tests: `shortage(needed, usedHere, left)`, `materialsCost(project, fabrics, notions)` → `{ total, missing }`, opciones excluidas. Entretela y forro en `fabrics/catalog.ts`. Commit.

### Task 3: Web — espacio de trabajo
`Workspace.tsx`, `StashPicker.tsx`, `ProjectDetailPage.tsx`: foto, ancho, quedan, necesito/usé, faltante, por comprar y vincular, opción/elegida y aviso, otros materiales, costo. Commit.

### Task 4: Web — crear desde el proyecto
`FabricNewPage`, `NotionNewPage`, `projects/api.ts` (`addToProject`). Commit.

### Task 5: E2E y revisión
Entretela; necesito → «Te faltan»; por comprar y vincular; crear tela desde el proyecto; opción → quitar opciones; costo. Commit.
