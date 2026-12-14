# Copias de seguridad — diseño

Ticket CO-21. La usuaria eligió el 2026-12-14: solo en esta Mac (descartó iCloud Drive, disco externo y repo privado). No protege si se rompe o se pierde la Mac.

- **Dónde:** `BACKUP_DIR`. Sin configurar: `~/Costura-copias`, fuera del repo; si hay `DATA_DIR`, al lado de esa carpeta (`<DATA_DIR>-copias`), para que las pruebas nunca toquen las copias reales.
- **Qué:** una carpeta por copia (`2026-12-14_15-30-05`) con los `.json` y `files/`. Sirve tal cual como `DATA_DIR`. `copia.json` guarda la fecha y una huella del contenido.
- **Cuándo:** al arrancar el server y cada hora, solo si algo cambió desde la última; y con el botón de Ajustes.
- **Seguridad:** se arma en una carpeta temporal y se renombra al final. Si un `.json` está dañado o no hay datos, no se hace copia y Ajustes lo dice.
- **Cuáles quedan:** las 24 últimas, la última de cada día por 30 días y la última de cada mes para siempre.
- **Fotos:** se copian como clon (no ocupan espacio de más en una Mac).
- **Fuera de alcance:** restaurar desde la app (CO-56). Está en `docs/deployment.md` cómo hacerlo a mano.
