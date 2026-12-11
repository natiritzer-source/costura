# Menú y secciones como Threadloop — diseño corto

Aprobado el 2026-12-12 («hazlo»). Ticket CO-47; incluye CO-45 y parte de CO-46.

**Para qué:** que la estructura de Costura refleje cómo funciona Threadloop, revisado completo el mismo día.

**Menú** (barra lateral; en el celular, el desplegable con los mismos grupos):
Inicio · *Inventario*: Telas, Mercería · *Costura*: Proyectos, Patrones, Tareas y compras · *Tú*: Medidas, Estadísticas · abajo: Ajustes y el botón de tema.

**Cambios:**
- `/` muestra **Inicio**: cuántas telas (y metros) y cuánta mercería tienes (sin archivadas), lo último que cargaste (hasta 4, mezclando las dos) y una **ruleta** que elige una tela activa al azar. El logo lleva a Inicio.
- «Compras» pasa a **«Tareas y compras»** en `/tareas` (`/compras` redirige): junta tareas y compras de todos los proyectos. Próximamente.
- **Estadísticas** en `/estadisticas`: Próximamente.
- Textos de Próximamente corregidos para Proyectos, Patrones, Tareas y compras, Medidas y Estadísticas.
- **Ajustes** en `/ajustes`: tema (claro, oscuro, del sistema), y **Exportar tus datos**: `GET /api/export` baja `costura-AAAA-MM-DD.json` con telas y mercería, sin fotos (igual que Threadloop).
- Las preferencias guardadas en el navegador avisan a todas las partes de la pantalla cuando cambian, para que el tema elegido en Ajustes se vea al instante en el botón del menú.

**Fuera:** moneda, unidades, importar, comunidad, «Explorar».

**Enfoques:** (1) solo renombrar y reordenar el menú — no cubre Inicio ni Ajustes, que Threadloop sí tiene; (2) menú agrupado con Inicio y Ajustes funcionales y el resto como Próximamente (elegido); (3) construir también Estadísticas — es una entrega propia (CO-38).

**A criterio de quien construye:** textos, íconos, cómo se ve la ruleta.
