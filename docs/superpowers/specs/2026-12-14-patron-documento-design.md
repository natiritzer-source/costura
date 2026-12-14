# Patrón del proyecto: link, documento y visor — diseño

Ticket CO-57. Pedido de la usuaria (2026-12-14): al agregar un proyecto, poder cargar tanto el link del patrón como el documento, y tener un visor para usar mientras trabaja.

- **Datos:** cada patrón del proyecto suma `url` y `files: {id, name}[]` (hasta 5: muchos patrones traen moldes e instrucciones aparte). PDF de hasta 50 MB, o fotos.
- **Link pegado como nombre:** pasa a `url`, y el nombre sale de la dirección. También para lo ya cargado.
- **Crear proyecto:** la sección Patrones aparece también ahí, con un campo «nombre o link» y «Subir documento».
- **Visor:** debajo del patrón, con «Pantalla completa» y «Abrir aparte». Usa el visor de PDF del navegador, sin dependencias nuevas.
- **La página del link** se abre en otra pestaña: casi ninguna tienda deja mostrarse dentro de otra página.
- **Borrado:** quitar un patrón con documentos o un documento pide confirmación y borra el archivo, salvo que lo use otro proyecto (por ejemplo, una copia).
- **Fuera de alcance:** la biblioteca de patrones (CO-24) y leer el patrón (CO-26, CO-51).
