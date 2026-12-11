# Deployment

## 1. En esta Mac, a mano

```sh
npm ci
npm run build
npm start            # http://127.0.0.1:4300
```

`PORT=5000 npm start` para usar otro puerto. Para verla desde otros dispositivos de la red de casa: `HOST=0.0.0.0 npm start` (queda abierta a toda la red, sin login).

## 2. En esta Mac, siempre prendida (launchd)

`deploy/com.costura.server.plist` deja el server corriendo al iniciar sesión y lo reinicia si se cae.

```sh
npm run build
sed -e "s#__REPO__#$PWD#" -e "s#__NODE__#$(which node)#" deploy/com.costura.server.plist > ~/Library/LaunchAgents/com.costura.server.plist
launchctl load ~/Library/LaunchAgents/com.costura.server.plist
```

- Logs: `/tmp/costura.log`.
- Después de un `git pull`: `npm run build` y `launchctl kickstart -k gui/$(id -u)/com.costura.server`.
- Para sacarlo: `launchctl unload ~/Library/LaunchAgents/com.costura.server.plist`.

## 3. En un server aparte (Docker)

```sh
docker build -t costura .
docker run -d --name costura -p 8080:8080 --restart unless-stopped costura
```

La imagen escucha en `0.0.0.0:8080` y tiene `HEALTHCHECK` en `/healthz`. Delante conviene un proxy con HTTPS (Caddy, nginx o el del proveedor). El server no tiene dependencias de runtime, así que también corre sin Docker en cualquier máquina con Node 24: copiar el repo, `npm ci && npm run build && HOST=0.0.0.0 npm start`.

Checklist antes de exponerlo a internet: HTTPS, login si hay datos privados, secretos en variables de entorno, backups de los datos cuando existan.
