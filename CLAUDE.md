# Costura: reglas para Claude

## Prohibido usar APIs de IA

- **No configurar, instalar ni usar la API de Claude** (`@anthropic-ai/sdk`, `api.anthropic.com`, claves `sk-ant-…`, `ANTHROPIC_API_KEY`) **ni ninguna otra API de IA paga** (OpenAI, Gemini, Mistral, etc.). Tampoco proponerla como camino por defecto.
- Todo lo que requiera generar o reescribir texto se hace con **Claude normal** (claude.ai, Claude Code o Claude en Chrome con la suscripción).
- **Única excepción:** antes de hacer cualquier cosa con una API de IA, avisarlo con este cuadro y esperar un sí explícito:

  > 🟥 **AVISO: USO DE API DE IA**
  > Qué API, para qué, costo estimado y qué datos se enviarían.
  > **No voy a hacerlo sin tu aprobación explícita.**

- `tools/no-ai-apis.test.mjs` falla si aparece código, dependencias o claves de APIs de IA. No lo desactives ni lo modifiques para que pase.

## Trabajo por tickets

- La única lista de trabajo es `tickets/tickets.js` (se ve en `tickets/board.html`). Las épicas definen qué falta para terminar el proyecto.
- Antes de programar algo, tiene que existir su ticket. Si la usuaria pide algo nuevo, se agrega como ticket (en «Ideas» si no está priorizado) y se le avisa en qué lugar de la fila queda.
- Un solo ticket en `doing` a la vez. Al empezar, pasarlo a `doing`; al terminar, a `done` solo si cumple todos sus criterios y pasan los tests. Actualizar `updated`.
- Si aparece una falla en algo hecho, abrir un ticket nuevo que nombre al anterior, sin reabrir la discusión.
- Los tickets con `needsOk: true` esperan un sí explícito de la usuaria.
- Diseños en `docs/superpowers/specs/`, planes en `docs/superpowers/plans/` (`AAAA-MM-DD-tema.md`).

## Cómo trabajar en el proyecto

- Conversación con la usuaria en español.
- Workspace Nx con npm y Node 24 (`.nvmrc`). Siempre desde la raíz del repo.
- `npm run dev` levanta Vite en http://localhost:4210 y el server en 127.0.0.1:4300 (Vite le pasa `/api`).
- `npm run check` corre lint, tipos, build y tests. Tiene que pasar antes de cada commit.
- `apps/web`: React 19 + TypeScript estricto + Vite + Tailwind CSS v4. Páginas en `src/pages`, rutas en `src/routes/router.tsx`, llamadas al server en `src/api/`.
- **Estilos: Tailwind + HeroUI v3** (`@heroui/react`, elegido por la usuaria el 2026-12-28, CO-97). HeroUI es la única librería de componentes; no sumar otras (Material UI, etc.). Lo demás, con clases de Tailwind en el JSX. Nada de CSS aparte salvo `src/index.css`, donde viven los tokens y el tema. Estilo buscado: joven, femenino y simple.
- `apps/server`: Node sin framework (`node:http`), TypeScript ejecutado directo por Node 24, sin paso de build. Endpoints en `src/api.ts`, tests en `test/`.
- La configuración del server sale solo de variables de entorno (`HOST`, `PORT`, `WEB_DIR`; ver `.env.example`). Nada de rutas ni hosts fijos en el código: así el mismo código corre acá y en un server aparte (ver `docs/deployment.md`).
- Por defecto el server escucha solo en `127.0.0.1`. No cambiarlo a `0.0.0.0` en esta máquina sin preguntar.
- Secretos en `.env.local` (fuera de git), nunca en el código ni en el navegador.
- Los datos de la usuaria (`data/`, o `DATA_DIR`) **no van a git**: el repo es público. Los tests usan siempre una carpeta temporal, nunca `data/`.
- Inventario de telas: tipos y fibras en `apps/web/src/features/fabrics/catalog.ts`, reglas en `suggest.ts`. El modelo existe dos veces (`apps/server/src/fabrics/model.ts` y `apps/web/src/features/fabrics/types.ts`): cambiar los dos juntos.
- E2E sin Chromium instalado: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run test:e2e`.
