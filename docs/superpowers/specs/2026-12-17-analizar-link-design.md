# «Analizar» el link del proyecto (CO-88) y STL sin modelos con link (CO-90)

Aprobado el 2026-12-17.

## Para qué
Pegar el link del proyecto y completar lo que la página diga, sin IA. Y que STL
no repita el link: el link del modelo es el del proyecto.

## Lo que se encontró
MakerWorld, Printables y Thingiverse responden 403 al server (bloquean la lectura
automática). La página de MakerWorld trae placas, gramos y color de cada
filamento y tiempo, pero no se puede leer desde Costura y no se saltea el
bloqueo. Subir el 3MF quedó fuera por elección de la usuaria.

## Approaches
- **Elegido: solo con el link.** El server lee la página con el lector de
  telas y filamentos; trae título, foto y descripción.
- Descartado por ahora: subir el 3MF para traer piezas y filamentos.
- Descartado: leer las páginas bloqueadas con un navegador automático. Es
  saltear la protección del sitio.

## CO-90
- STL no pide nombre o link de modelo: solo «Subir archivo» (STL, 3MF o PDF), que
  crea un modelo con el nombre del archivo.
- Los modelos guardados con link se siguen viendo con su link y se pueden quitar.
- Lo escrito sin agregar ya no incluye modelos.

## CO-88
- Botón «Analizar» al lado de «Link al proyecto», mientras se edita.
- `POST /api/import/project` con `{ url }` → `{ site, page: { title, description, imageUrl } }`:
  título del producto, `og:title`, `<h1>` o `<title>`; descripción del producto u
  `og:description`; la foto como en telas.
- Completa solo lo vacío: título, descripción, primera foto (traída con
  `/api/import/image`). En costura y tejido agrega el patrón con el link (y su
  miniatura sale sola) si no hay uno con ese link. En 3D no agrega nada más.
- Si la página no se deja leer: el link queda y aparece «Esta página no deja que
  Costura la lea. Completa el resto a mano.».
- Nada se guarda hasta Guardar. Mismas reglas de seguridad que CO-16.
