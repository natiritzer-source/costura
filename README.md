# Costura

Plataforma web en React que corre en un server propio: hoy en esta máquina, mañana en un server aparte sin cambiar código.

## Contexto para otra sesión

Leer [CLAUDE.md](CLAUDE.md) (reglas de trabajo) y [docs/](docs/README.md). El trabajo pendiente está en `tickets/tickets.js` (abrir `tickets/board.html`).

## Desarrollo

Requiere Node 24 (ver `.nvmrc`). Desde la raíz del repo:

```sh
npm ci
npm run dev
```

Abrir http://localhost:4210. Nx levanta el server (127.0.0.1:4300, se reinicia al editar) y Vite, que le pasa las llamadas a `/api`.

```sh
npm run typecheck  # Tipos de web, server y e2e
npm run lint       # ESLint
npm run build      # Typecheck + build en dist/apps/web/
npm test           # Tests del server y guarda contra APIs de IA
npm run check      # Todo lo anterior junto (correr antes de cada commit)
npm run serve      # Build + server de producción en http://127.0.0.1:4300
npm run test:e2e   # Playwright contra el server de producción
```

Instalar Chromium una vez con `npx playwright install chromium`.

## Workspace Nx

```text
apps/
├── web/                      # React 19 + TS + Vite + Tailwind v4
│   ├── project.json          # Targets: dev, build, typecheck, lint
│   ├── vite.config.ts        # Puerto 4210, proxy /api → server
│   └── src/
│       ├── main.tsx
│       ├── App.tsx           # Router
│       ├── index.css         # Tailwind y tokens (@theme)
│       ├── routes/router.tsx
│       ├── pages/
│       └── api/              # Cliente del server
├── server/                   # Node 24 sin framework, TS sin build
│   ├── project.json          # Targets: dev, serve, typecheck, lint, test
│   ├── src/main.ts           # Entrada: lee HOST/PORT/WEB_DIR
│   ├── src/server.ts         # /api, /healthz y la app compilada
│   ├── src/api.ts            # Rutas JSON
│   └── test/
└── web-e2e/                  # Playwright
tools/no-ai-apis.test.mjs     # Falla si aparece una API de IA paga
deploy/                       # Servicio launchd para dejarlo corriendo en la Mac
Dockerfile                    # Imagen para un server aparte
```

## Producción

Ver [docs/deployment.md](docs/deployment.md): correrlo en esta Mac (a mano o siempre prendido con launchd) o en el server personal con Docker (imagen en ghcr.io, igual que wedding).
