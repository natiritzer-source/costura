# Deployment

## 1. En esta Mac, a mano

```sh
npm ci
npm run build
npm start            # http://127.0.0.1:4300
```

`PORT=5000 npm start` para usar otro puerto. Para verla desde otros dispositivos de la red de casa: `HOST=0.0.0.0 npm start` (queda abierta a toda la red, sin login).

### Tus datos

Todo (telas, lanas, mercería, proyectos, medidas y fotos) se guarda en la carpeta `data/` (o en la de `DATA_DIR`). **No va a git** porque el repo es público.

### Copias de seguridad

El server copia la carpeta entera, con fotos, al arrancar y cada hora, solo si algo cambió. Las copias van a `~/Costura-copias` (o `BACKUP_DIR`), una carpeta por copia. Quedan las 24 últimas, la última de cada día por 30 días y la última de cada mes. Ajustes muestra cuándo fue la última y tiene un botón para hacer una ahora.

Están en la misma máquina: no protegen si se rompe o se pierde. Para eso, copia `~/Costura-copias` a otro lugar.

Para volver a una copia: apaga el server, cambia el nombre de `data/` a `data-vieja/` y copia la carpeta de la copia como `data/`. Cada copia sirve tal cual como carpeta de datos.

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
docker run -d --name costura -p 8080:8080 -v costura-data:/app/data -v costura-copias:/app/copias --restart unless-stopped costura
```

Tus datos quedan en el volumen `costura-data` (`/app/data` dentro del contenedor): sobreviven a una imagen nueva. Para mudar los datos de esta Mac, copia **la carpeta `data/` entera** (los `.json` y `files/`, que son las fotos) a ese volumen; tiene que poder escribirla el usuario `node`.

La imagen escucha en `0.0.0.0:8080` y tiene `HEALTHCHECK` en `/healthz`. Delante conviene un proxy con HTTPS (Caddy, nginx o el del proveedor). El server no tiene dependencias de runtime, así que también corre sin Docker en cualquier máquina con Node 24: copiar el repo, `npm ci && npm run build && HOST=0.0.0.0 npm start`.

Checklist antes de exponerlo a internet: HTTPS, login si hay datos privados, secretos en variables de entorno, copias de seguridad fuera de ese server.
