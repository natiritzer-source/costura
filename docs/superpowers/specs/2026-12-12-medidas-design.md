# Medidas — diseño

Pedido del 2026-12-12: «trabaja en medidas». Revisado contra Threadloop (guía «Measurements and people»). La usuaria aprobó el diseño propuesto («Sí, hazlo»). Ticket CO-35.

## Qué hace Threadloop

Medidas tuyas y de otras personas; la primera queda como «Yo»; las personas aparecen en «para quién» de los proyectos; «Medir» actualiza y las medidas viejas quedan con fecha en un desplegable; notas para lo que no está en la lista. La guía no muestra la lista de medidas, unidades, guía de cómo medir ni tablas de talles.

## Objetivos

1. **Página Medidas:** lista de personas; agregar, renombrar, elegir quién eres tú, eliminar avisando en qué proyectos aparece.
2. **Ficha de la persona:** medidas actuales y su fecha, notas, proyectos que son para ella.
3. **Medidas en cm, agrupadas**, ninguna obligatoria: General (altura); Torso (contorno de cuello, busto alto, busto, bajo busto, cintura, cadera alta, cadera, ancho de hombros, largo de hombro, ancho de espalda, ancho de pecho, talle delantero, talle espalda, separación de busto, altura de busto); Brazos (largo de brazo, contorno de brazo, contorno de muñeca); Piernas (tiro, largo de pierna, entrepierna, contorno de muslo, de rodilla y de tobillo).
4. **Medidas propias:** nombre y valor, para lo que no está en la lista.
5. **Historial por toma:** «Tomar medidas» guarda una toma con fecha (empieza con los valores de la última, para cambiar solo lo nuevo); la ficha muestra la diferencia con la toma anterior («Cintura 72 cm (+2)»); una toma se puede borrar.
6. **Guía:** un texto corto de cómo tomar cada medida, junto al campo.
7. **Proyectos:** «Para quién» linkea a la ficha.

## Fuera de alcance

Pulgadas, imágenes en la guía, tablas de talles y comparar con patrones (necesita Patrones; qué talle cortar es CO-36), compartir medidas.

## Enfoques considerados

- **Por toma (elegido):** cada toma es la foto completa de un día; es como se mide en la práctica y como lo hace Threadloop.
- **Por medida:** cada valor con su fecha; más detalle, más difícil de leer y cargar.

## Cómo está hecho

- Persona: `{ name, isMe, notes, takes: Take[] }`; `Take = { id, date, values: { [clave]: cm }, custom: { name, value }[] }`. Las claves de medidas viven en el server (para validar) y en la web (con nombre, grupo y guía). Personas guardadas antes reciben `notes: ''` y `takes: []`.
- Límites: valores mayores que 0 y hasta 300 cm; hasta 30 medidas propias de nombre ≤40; hasta 200 tomas; notas ≤5000.
- Rutas: `/medidas`, `/medidas/:id`, `/medidas/:id/tomar`, `/medidas/:id/editar`.

## A criterio de quien construye

Textos de la guía, cómo se ve el historial, orden de la ficha.
