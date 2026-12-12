# Importar una tela desde el link de la tienda (CO-16)

Aprobado por la usuaria el 2026-12-12 («Sí, hazlo»).

## Para qué
Cargar una tela comprada online sin copiar dato por dato: pegas el link de la tienda y el formulario de «Agregar tela» se completa. Tú revisas y guardas.

## Objetivos
- En «Agregar tela», un campo «Importar desde un link» con el botón «Importar».
- Se completa lo que la página trae: nombre, foto, precio, color, tipo, composición, ancho, peso (liviana/media/pesada o g/m²), cuidado, tienda y link.
- Aviso «Datos importados de <sitio>: revisa antes de guardar». No se guarda nada hasta Guardar.
- Si la página no se puede leer, un mensaje claro y el formulario sigue igual.

## Fuera de alcance
- IA (prohibido usar APIs de IA; Claude local es CO-10).
- Moneda: el precio se importa como número; la moneda es CO-46.
- Importar a mercería, actualizar una tela ya guardada, importar varias de una vez.

## Anti-objetivos
- Que el server lea direcciones de la propia Mac o de la red de la casa (SSRF).
- Que se guarde algo sin que la usuaria lo vea.

## Cómo
- **Lector seguro** (`apps/server/src/import/read-page.ts`): versión TypeScript del de job-search-engine. Solo http/https en puertos 80/443, sin usuario/clave, toda respuesta de DNS (también tras redirecciones) debe ser pública; límite 2 MB (páginas) o 5 MB (fotos), 10 s, 5 redirecciones.
- **Extractor** (`apps/server/src/import/fabric-page.ts`, funciones puras): en orden, JSON-LD `Product`, metadatos `og:` / `product:price`, `itemprop`, y la tabla de datos de la tela (`th`/`td`, `dt`/`dd`, «Etiqueta: valor») con etiquetas en alemán, español e inglés. Diccionario corto de fibras, tipos, colores y símbolos de cuidado → ids del catálogo y texto en español. Busca en el texto «140 cm», «100% Seide», «180 g/m²».
- **API**: `POST /api/import/fabric {url}` → `{ fabric: Imported, site }`. `POST /api/import/image {url}` → los bytes de la foto (JPG/PNG/WebP), que la web pasa por la subida de fotos de siempre (foto grande y miniatura). Así no quedan archivos huérfanos si no guardas.
- **Web**: `FabricNewPage` muestra el campo; al importar, el `FabricForm` se vuelve a montar con lo importado como valores iniciales (prop `prefill`). El cuidado importado cuenta como «tuyo».

## Lo que decide quien construye
- Las palabras exactas del diccionario; el texto exacto de los mensajes de error.
- Pruebas del server con un lector inyectado (nunca red real); E2E con la respuesta de la API simulada en el navegador.

## Enfoques considerados
1. **Reglas sobre los datos de la página (elegido):** gratis, local, sin IA; funciona bien en tiendas con datos ordenados (Komolka, Shopify, Tiendanube) y al menos da nombre, foto y precio en las demás.
2. IA paga leyendo la página: prohibido por CLAUDE.md.
3. Reglas a medida por tienda: más exacto en esas tiendas, pero no sirve en las demás; el extractor genérico ya cubre Komolka.
