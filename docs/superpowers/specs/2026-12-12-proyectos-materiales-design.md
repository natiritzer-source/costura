# Proyectos, entrega 1b: materiales completos — diseño

Pedido del 2026-12-12: «siento que le está faltando materiales, telas, mercería y demás». Revisé Threadloop (su guía de proyectos) y lo comparé con la entrega 1. La usuaria aprobó las 7 mejoras propuestas («Las 7, como propones»). Ticket CO-48.

## Qué hace Threadloop

Patrones, telas y mercería en el espacio de trabajo, cada uno con talle, calce y uso; lo usado se descuenta y queda en el registro de la tela; en la etapa de idea se agregan varias opciones; las compras se vinculan después a una tela o mercería y pueden tener costo sin estar en el inventario; el costo del proyecto suma lo usado según su precio. No tiene «cuánto necesito», aviso de faltante, entretela ni forro, ni crear una tela desde el proyecto.

## Objetivos

1. **Cada material dice más:** foto chica, ancho (telas) y «Quedan X» en cada fila y en el buscador.
2. **Necesito y usé:** cada tela y mercería del proyecto tiene «Necesito» además de «Usé». Si lo que todavía necesitas supera lo que queda, la fila dice «Te faltan X». Lo que todavía necesitas = necesito − lo que ya usaste en este proyecto; lo que queda es el de siempre (comprado − usado en todos los proyectos).
3. **Entretela y forro** son tipos de tela (viven en Telas con metros, ancho y precio). **Otros materiales:** filas de texto libre (nombre, cantidad como texto, precio), hasta 30.
4. **Por comprar:** una tela o mercería que no tienes se agrega con una descripción y lo que necesitas; la fila dice «Por comprar: X». Cuando la cargues, «Vincular» la une a una de tu inventario.
5. **Crear desde el proyecto:** el buscador ofrece «Crear tela nueva» / «Crear mercería nueva»; al guardarla queda agregada al proyecto y vuelves a él.
6. **Opción o elegida:** cada tela y mercería es elegida u opción. Mientras el proyecto es «Idea», lo nuevo entra como opción. Las opciones no cuentan para el faltante ni el costo. Si el proyecto ya no es idea y quedan opciones, un aviso ofrece quitarlas.
7. **Costo de materiales:** suma, por cada tela y mercería elegida, lo usado × (precio ÷ cantidad comprada), más el precio de los otros materiales. Si algo usado no tiene precio o cantidad, se dice cuántos quedaron afuera.

## Fuera de alcance

Reservar tela para un proyecto, convertir lo que sobra en retazo (CO-42), pasar «Por comprar» a la lista de compras (entrega 2, que lo va a tomar de acá), costo del patrón y de tu hora (entrega 4).

## Enfoques considerados

- **A. Filas por comprar como compras de la entrega 2:** separaría lo que el proyecto necesita en dos lugares.
- **B. Todo en el espacio de trabajo (elegido):** la fila de tela o mercería puede estar vinculada o «por comprar»; la entrega 2 va a leer de acá los faltantes y lo por comprar.

## Cómo está hecho

- Tela del proyecto: `{ fabricId: string | null, wanted, use, neededMeters, usedMeters, option }`; mercería: `{ notionId: string | null, wanted, neededAmount, usedAmount, option }`; `others: { name, amount, price }[]`. Una fila necesita id o `wanted`. Los proyectos guardados antes reciben los valores por defecto al leerse.
- Cálculos puros en `features/projects/usage.ts` (`shortage`, `materialsCost`).
- Crear desde el proyecto: `/telas/nueva?proyecto=<id>` y `/merceria/nueva?proyecto=<id>`.

## A criterio de quien construye

Textos, orden dentro de cada fila, cómo se ve el aviso de opciones.
