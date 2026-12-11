# Arquitectura

## Piezas

- **web** (`apps/web`): SPA en React 19, TypeScript estricto, Vite y Tailwind CSS v4 (plugin de Vite, sin paso de build aparte). Diseño mínimo por ahora. Habla con el server solo por `/api`, siempre del mismo origen.
- **server** (`apps/server`): un proceso Node 24 con `node:http`, sin framework ni dependencias de runtime. Sirve:
  - `/api/*`: la API JSON (`src/api.ts`). Hoy: `/api/health` y `/api/fabrics` (listar, crear, ver, editar, eliminar).
  - `/healthz`: chequeo de vida para launchd, Docker o un balanceador.
  - todo lo demás: la app compilada (`dist/apps/web`), con `index.html` para las rutas de React.

## Desarrollo vs. producción

| | Desarrollo | Producción |
|---|---|---|
| Web | Vite en :4210 con recarga en caliente | Archivos compilados servidos por el server |
| Server | `node --watch` en :4300 | `node apps/server/src/main.ts` |
| Origen | Vite le pasa `/api` al server | Un solo origen y puerto |

## Decisiones

- **Mismo origen siempre.** Sin CORS ni URLs de API en la web: mover la plataforma de máquina no toca el frontend.
- **Configuración por entorno** (`HOST`, `PORT`, `WEB_DIR`). Por defecto solo `127.0.0.1`.
- **TypeScript sin build en el server.** Node 24 ejecuta `.ts` directo (`erasableSyntaxOnly` en `tsconfig.base.json` lo garantiza).
- **Nx** cachea typecheck, lint y build, y encadena dependencias (`web:dev` levanta `server:dev`; `server:serve` compila la web antes).
- **Datos:** un archivo JSON por colección en `DATA_DIR` (hoy `telas.json`), escrito de a una vez y de forma atómica (`apps/server/src/fabrics/store.ts`). Si hace falta una base de datos, se reemplaza ese módulo sin tocar las rutas. La carpeta no va a git: el repo es público.
- **Varios dispositivos:** el server es el único dueño de los datos y toda pantalla (web, app instalada o una futura app del iPad) entra por `/api`. Ver CO-07 en el tablero.
