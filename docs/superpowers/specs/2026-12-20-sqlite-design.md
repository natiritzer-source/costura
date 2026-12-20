# Datos en SQLite (CO-95)

Aprobado el 2026-12-20.

## Para qué

Que todos los datos de Costura vivan en una base SQLite dentro de la carpeta de datos (`/data` en Unraid), como el proyecto wedding: un solo archivo, cambios con transacción y la misma forma de trabajar en los dos proyectos.

## Objetivos

- Las 10 listas (telas, mercería, lanas, filamentos, proyectos, personas, plantillas, colecciones, sueltas, deseos) se guardan en `DATA_DIR/costura.sqlite`.
- La primera vez que arranca, si hay `.json` y la tabla está vacía, se importan solos, todo o nada. Los `.json` quedan sin tocar como respaldo y ya no se usan.
- Las copias de seguridad copian la base de forma consistente, más las fotos. Una copia sigue sirviendo tal cual como `DATA_DIR`. Se mantienen las reglas de cuántas se guardan y de copiar solo si algo cambió.
- Exportar datos, la API y las pantallas no cambian.

## Fuera de alcance

- Columnas por campo (modelo relacional completo).
- Mover las fotos a la base: siguen en `DATA_DIR/files`.
- Borrar los `.json` viejos.

## Anti-objetivos

- Perder o duplicar datos al importar.
- Una copia de seguridad tomada a medio escribir.
- Dependencias nuevas: se usa `node:sqlite`, que viene con Node 24.

## Caminos considerados

1. **Una tabla por lista, registro entero como JSON** (elegido). Columnas `id TEXT PRIMARY KEY`, `created_at`, `updated_at`, `data TEXT` (el registro completo). El resto del código no cambia: defaults y `upgrade` siguen aplicándose al leer.
2. Una columna por campo: cientos de campos con listas anidadas y el modelo ya duplicado entre web y server. Mucho trabajo y riesgo sin ganancia hoy.
3. Una sola tabla `(kind, id, data)`: más simple, pero mezcla todo y se lee peor con otra herramienta.

## Diseño

- `apps/server/src/store/database.ts`: abre (y crea) `costura.sqlite` en `DATA_DIR`, una conexión por carpeta compartida por todos los stores del proceso. `PRAGMA busy_timeout = 5000` y journal clásico (sin WAL), como wedding, porque funciona en `/mnt/user` de Unraid.
- `createCollectionStore(dir, fileName, key, defaults, upgrade)` mantiene su firma y su interfaz (`list`, `get`, `create`, `update`, `remove`, `dir`). La tabla se llama como el archivo sin `.json` (`telas`, `merceria`…). Al crearse: `CREATE TABLE IF NOT EXISTS` y, si la tabla está vacía y existe `fileName`, importa sus registros en una transacción. Un `.json` dañado frena el arranque con un error claro en lugar de seguir con la lista vacía.
- `list()` ordena por `updatedAt` descendente, como hoy.
- Copias (`backups.ts`): huella = hash de todas las filas de todas las tablas (nombre, id, updated_at, data) más los nombres de las fotos. La copia se arma aparte con `VACUUM INTO <tmp>/costura.sqlite` y las fotos, y se renombra al final, como hoy. Sin base todavía y sin copias previas: no hace nada. Sin base pero con copias previas: error «No encuentro tus datos».
- Tests: carpeta temporal siempre. Los que leían o escribían `.json` a mano pasan a sembrar con un `.json` antes de abrir (prueba la importación) o a leer por el store.

## Queda a criterio de quien lo construye

- Nombres internos, la forma exacta de la huella y los mensajes de log.
