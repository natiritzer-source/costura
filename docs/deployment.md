# Deployment

## 1. En esta Mac, a mano

```sh
npm ci
npm run build
npm start            # http://127.0.0.1:4300
```

`PORT=5000 npm start` para usar otro puerto. Para verla desde otros dispositivos de la red de casa: `HOST=0.0.0.0 npm start` (queda abierta a toda la red; con `APP_PASSWORD` pide contraseña).

### Tus datos

Todo se guarda en la carpeta `data/` (o en la de `DATA_DIR`): telas, lanas, mercería, filamentos, proyectos, medidas y deseos en una base SQLite, `costura.sqlite` (como wedding), y las fotos en `files/`. **No va a git** porque el repo es público.

Antes eran archivos `.json`. La primera vez que arranca con la base, el server los pasa solo a `costura.sqlite` y los deja donde estaban, sin tocarlos, como respaldo: desde ahí ya no se usan. Si un `.json` está dañado, el server no arranca y dice cuál.

### Copias de seguridad

El server copia la base (una copia consistente, aunque se esté escribiendo) y las fotos al arrancar y cada hora, solo si algo cambió. Las copias van a `~/Costura-copias` (o `BACKUP_DIR`), una carpeta por copia. Quedan las 24 últimas, la última de cada día por 30 días y la última de cada mes. Ajustes muestra cuándo fue la última y tiene un botón para hacer una ahora.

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

## 3. En el server personal (Docker), igual que wedding

Cada push a `main` corre **Validar proyecto**. Si pasa, **Publicar imagen Docker** construye la imagen, la prueba (guarda una tela, la lee, hace una copia y revisa que el server no corra como root) y la publica para AMD64 y ARM64:

```text
ghcr.io/natiritzer-source/costura:latest
ghcr.io/natiritzer-source/costura:sha-COMMIT_COMPLETO
```

También se puede lanzar a mano: **Actions → Publicar imagen Docker → Run workflow**. El resumen de la Action trae el comando con la referencia exacta (digest).

La primera vez que se publica, el paquete queda **privado** en GitHub. Para bajarla sin login: GitHub → tu perfil → Packages → `costura` → Package settings → Change visibility → Public. Si lo dejas privado, en el server primero `docker login ghcr.io -u TU_USUARIO` con un token que pueda leer paquetes.

### En Unraid

Docker → Add Container, con la imagen `ghcr.io/natiritzer-source/costura:latest`:

- **Port**: contenedor `8080` → el puerto que quieras en el server (el de wedding ya usa el suyo; por ejemplo `8081`).
- **Path**: contenedor `/data` → `/mnt/user/appdata/costura/data`. Ahí quedan telas, proyectos y fotos.
- **Path**: contenedor `/copias` → `/mnt/user/appdata/costura/copias`. Las copias de seguridad automáticas.
- **Variable**: `APP_PASSWORD` → la contraseña para entrar (ver «Contraseña»).

No hace falta tocar permisos: como en wedding, el contenedor arranca como root, le da `/data` y `/copias` a `PUID:PGID` (por defecto `99:100`, el `nobody:users` dueño de `appdata`) y sigue como ese usuario, sin root. Para otro dueño, definir `PUID` y `PGID`.

### Con docker run

```sh
docker run -d --name costura --restart unless-stopped \
  -p 8081:8080 \
  -v /mnt/user/appdata/costura/data:/data \
  -v /mnt/user/appdata/costura/copias:/copias \
  -e APP_PASSWORD='tu-contraseña' \
  ghcr.io/natiritzer-source/costura:latest
```

Actualizar: `docker pull ghcr.io/natiritzer-source/costura:latest`, borrar el contenedor y crearlo de nuevo (o «Force update» en Unraid). Los datos no se tocan: viven en las carpetas montadas. Sin `-v` se pierden con el contenedor.

### Mudar los datos de esta Mac

Con el contenedor detenido, copia **la carpeta `data/` entera** (`costura.sqlite`, o los `.json` si todavía no arrancó con la base, y `files/`, que son las fotos) a `/mnt/user/appdata/costura/data`. Al arrancar, el contenedor se la da a `99:100`.

### Probar la imagen en esta Mac

```sh
docker build -t costura:local .
docker run --rm -p 8080:8080 -v "$PWD/data-docker:/data" costura:local
```

La imagen escucha en `0.0.0.0:8080` y tiene `HEALTHCHECK` en `/healthz`.

### Contraseña

Con la variable `APP_PASSWORD`, Costura pide esa contraseña antes de mostrar nada (la API responde 401 sin sesión). Al entrar queda una cookie por un año en ese navegador; `/salir` la borra. Si cambias la contraseña, se cierran todas las sesiones. `/healthz` queda abierto para Docker. Sin la variable no pide nada, como en esta Mac.

En Unraid: editar el contenedor → **Add another Path, Port, Variable…** → Config Type **Variable**, Key `APP_PASSWORD`, el valor que quieras → Apply. La contraseña vive solo ahí, nunca en el repo.

### Antes de abrirla a internet

Con `APP_PASSWORD` nadie entra sin la contraseña, pero sin HTTPS viaja sin cifrar: dentro de la red de casa o por Tailscale está bien. Para exponerla a internet hace falta antes HTTPS (proxy: Caddy, nginx o el de Unraid) y copias de seguridad fuera de ese server.
