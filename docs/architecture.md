# Arquitectura

## Piezas

- **web** (`apps/web`): SPA en React 19, TypeScript estricto, Vite y Tailwind CSS v4 (plugin de Vite, sin paso de build aparte). Diseño mínimo por ahora. Habla con el server solo por `/api`, siempre del mismo origen.
- **server** (`apps/server`): un proceso Node 24 con `node:http`, sin framework ni dependencias de runtime. Sirve:
  - `/api/*`: la API JSON (`src/api.ts`).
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
- **Datos:** todavía no hay base de datos. Cuando haga falta, va detrás de un módulo en `apps/server/src/` para poder cambiarla sin tocar las rutas.
