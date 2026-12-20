# Para correr Costura en un server aparte (como wedding). En esta Mac alcanza con npm run build && npm start.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
ENV NX_DAEMON=false NX_TUI=false
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run lint && npm run build

# The server only uses Node's own modules, so nothing is installed here and no
# step runs on the target platform: AMD64 and ARM64 build without emulation.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
COPY --from=build /app/package.json ./
COPY --from=build /app/apps/server/src/ apps/server/src/
COPY --from=build /app/dist/apps/web/ dist/apps/web/
# Your data (telas, fotos…) and its copies. Mount folders here so they survive new images.
ENV DATA_DIR=/data BACKUP_DIR=/copias
RUN mkdir -p /data /copias
# Starts as root only to give /data and /copias to PUID:PGID (default 99:100,
# Unraid's nobody:users), then the server drops to that user (apps/server/src/drop-root.ts).
ENV PUID=99 PGID=100
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "apps/server/src/main.ts"]
