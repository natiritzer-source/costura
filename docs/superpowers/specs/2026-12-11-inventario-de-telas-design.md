# Inventario de telas · primera versión

Estado: borrador para aprobar · Ticket: CO-06 · Épica: Telas

## Para qué

Natasha está aprendiendo a coser y compra telas. Quiere un lugar donde tenerlas todas cargadas para:

- **En la tienda:** saber qué tiene antes de comprar más.
- **En casa:** antes de empezar a trabajar con una tela, saber cuánto tiene y qué puede hacer con ella.

Como recién empieza, la plataforma le completa lo que todavía no sabe de cada tela (facilidad, lavado, encogimiento, ideas), siempre marcado como sugerencia que ella puede corregir.

## Objetivos

- Ver todas las telas y encontrar una rápido (buscar por tipo, color, composición o tienda).
- Cargar una tela nueva con pocos datos.
- Ver la ficha de una tela, editarla y eliminarla.
- Recibir sugerencias de facilidad, lavado, encogimiento e ideas de proyectos a partir del tipo y la composición.

## Fuera de esta versión (tickets aparte)

- IA (ideas y consejos con Claude Code local): siguiente ticket.
- Foto de la tela.
- Superficie que queda, descontando recortes (CO-05).
- Uso desde el celular fuera de casa y login.

## Anti-objetivos

- Que cargar una tela sea un trámite: solo el tipo es obligatorio.
- Que una sugerencia parezca un dato seguro: siempre se ve como sugerencia hasta que ella la confirma o la cambia.
- Perder datos: nada se borra sin confirmación y el archivo se escribe de forma segura.

## Enfoques considerados

- **A. Versión real con sugerencias de una tabla local (elegido).** Funciona sin conexión, gratis y al instante; la IA se suma después sin rehacer nada.
- B. Versión real con IA desde el principio. Más lenta de ver: hay que conectar Claude Code primero.
- C. Maqueta clickeable descartable. Rápida, pero no guarda nada y se rehace.

## Pantallas y flujo

Todo sale de **Mis telas** y vuelve ahí. `/` redirige a `/telas`.

| Ruta | Pantalla |
|---|---|
| `/telas` | Mis telas: buscador arriba, botón «Agregar tela», una línea por tela (tipo · color · composición, metros × ancho, tienda). Estado vacío con botón para cargar la primera. Sin resultados: mensaje y botón para limpiar la búsqueda. |
| `/telas/nueva` | Formulario de carga. |
| `/telas/:id` | Ficha: tus datos arriba; debajo, las sugerencias con su marca. Botones «Editar» y «Eliminar». |
| `/telas/:id/editar` | El mismo formulario, con los datos cargados. |

**Eliminar** pide confirmación nombrando la tela («¿Eliminar Lino · azul marino? No se puede deshacer.»). Al confirmar vuelve a Mis telas.

### Formulario (cargar y editar)

Datos que ella conoce:

- **Tipo** (obligatorio): lista de tipos comunes (popelina, lino, gabardina, denim, jersey, viscosa/rayón, gasa/chifón, satén, polar, lana, tul, etc.) + «Otro» con texto libre.
- **Composición:** filas fibra + %, con «Agregar fibra». Fibras: algodón, lino, viscosa, poliéster, lana, seda, elastano, nylon, otra. Si no suma 100% se avisa, pero se puede guardar (a veces la etiqueta no está completa).
- **Color:** texto libre.
- **Dónde la compraste:** nombre de la tienda y link opcional.
- **Cantidad:** metros (largo) y ancho en cm, opcionales.
- **Notas:** texto libre.

Sugerencias (mi decisión: en el mismo formulario, no en un paso aparte). Debajo de los datos aparece la sección «Sugerencias» y se actualiza mientras ella elige tipo y composición:

- **Facilidad:** fácil / media / difícil, con el porqué (ej.: «resbala al cortar»).
- **Lavado:** a mano o lavarropas y temperatura, secado, plancha.
- **Encogimiento:** rango estimado (ej.: 3–5%) y el consejo de prelavar.
- **Ideas de proyectos:** 3–5 según el tipo.

Facilidad, lavado y encogimiento se pueden cambiar. Si ella no los toca, se guardan como «sugerido»; si los cambia, quedan como «tuyo». Además puede cargar el **encogimiento medido** después de prelavar, que reemplaza al estimado.

## Cómo se arma

- **Sugerencias:** función pura en `apps/web/src/features/fabrics/` que recibe tipo y composición y devuelve las sugerencias, usando una tabla de fibras y de tipos de tejido. El tejido (jersey, gasa, satén…) pesa en la facilidad; la fibra dominante, en lavado y encogimiento. Con tests.
- **Datos:** el server guarda todo en `data/telas.json` (carpeta configurable con `DATA_DIR`), fuera de git porque el repo es público. Escritura segura: archivo temporal y renombrar.
- **API:** `GET/POST /api/fabrics`, `GET/PUT/DELETE /api/fabrics/:id`. El server valida los datos (tipos, largos máximos, números positivos) y responde errores en JSON.
- **Web:** React Router con las rutas de arriba, Tailwind, textos en español (tú). La búsqueda filtra en el navegador.
- **Tests:** API del server con `node --test`; reglas de sugerencias con `node --test`; e2e de Playwright para cargar, editar y eliminar una tela.

## Decisiones que tomé yo (revisar)

1. Solo el tipo es obligatorio.
2. Sugerencias en el mismo formulario, en vivo, en lugar de un segundo paso.
3. La tela no tiene nombre propio: se muestra como «Tipo · color».
4. Ideas de proyectos fijas por tipo en esta versión (sin tener en cuenta los metros); con la IA pasan a considerar cuánto tienes.
5. Unidades: metros y centímetros.

## Lo que queda al constructor

Textos exactos de la interfaz, el contenido detallado de la tabla de fibras y tejidos, y la estructura de componentes.
