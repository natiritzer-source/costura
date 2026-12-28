# Diario del proyecto (CO-108) y sin «Compras» (CO-109)

**Para qué:** anotar durante el proyecto lo que pasa y lo que se aprende, para no repetir errores si se vuelve a hacer. Más adelante, un resumen (CO-110).

## Qué es

- Una sección «Diario» en la página del proyecto, en su propia pestaña. No aparece al crear un proyecto.
- Cada entrada tiene fecha (hoy, se puede cambiar), texto e imágenes (hasta 8); alcanza con texto o con una imagen. Al principio tenía además un tipo; se quitó a pedido de la usuaria (CO-115).
- Se escribe sin entrar a «Editar» y se guarda en el momento, como los materiales (CO-107). Corregir y borrar, en «Editar».
- Lo más nuevo, primero.
- Salir con algo escrito y sin agregar pregunta antes.
- Al duplicar un proyecto, la copia empieza con el diario vacío.
- El archivo de una imagen se borra cuando ya nada la usa.

## Pestañas (CO-111)

La página del proyecto tiene dos: «Info del proyecto» (todo lo demás, salvo «General») y «Diario». Las dos comparten la edición: cambiar de pestaña no pierde nada y «Guardar» guarda ambas. Al crear no hay pestañas.

## Tarjeta fija y calendario (CO-113, CO-114)

- «General», con la foto, queda arriba de las pestañas y no cambia; las pestañas ocupan todo el ancho.
- Entradas: por mes, una tarjeta cada una, con el texto a la izquierda y la foto grande a la derecha (CO-116; antes, renglones de cuaderno).
- Calendario: el mes con la foto de cada día o, si no hay, el comienzo del texto (un punto en el celular). Al elegir un día se lee debajo, y «Escribir» usa esa fecha. La vista elegida se recuerda en el navegador.

## Datos

`journal: { id, date, text, photos }[]` en el proyecto (hasta 500, texto de hasta 5000). Los proyectos de antes lo tienen vacío.

## «Compras»

Se quita la sección del proyecto. El campo `purchases` se conserva: lo usan «Tareas y compras» y las copias de seguridad viejas. Lo que falta comprar de los materiales va a la wishlist (CO-93).

## Descartado

- Un solo texto largo: no se puede ver por fecha.
- Resumen con una API de IA: prohibido en el proyecto. CO-110 junta lo escrito con materiales, costo y fechas, sin IA.
