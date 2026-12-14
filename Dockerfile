# Para correr Costura en un server aparte. En esta máquina alcanza con npm run build && npm start.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
ENV NX_DAEMON=false NX_TUI=false
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run lint && npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
# The server has no runtime dependencies: only its source, package.json and the built web app.
COPY package.json ./
COPY apps/server/src ./apps/server/src
COPY --from=build /app/dist/apps/web ./dist/apps/web
# Fabrics and other data live here. Mount a volume so they survive new images.
ENV DATA_DIR=/app/data BACKUP_DIR=/app/copias
RUN mkdir -p /app/data /app/copias && chown node:node /app/data /app/copias
VOLUME ["/app/data", "/app/copias"]
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "apps/server/src/main.ts"]
