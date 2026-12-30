# Rendimiento

El sistema corre en un servidor chico. Antes de tocar estas piezas, entender por qué son así.


**`core/security/sessions.js`.** Antes cada request protegido hacía un salto HTTP al
auth-service más cuatro consultas (blacklist, sesión activa, `UPDATE last_activity`,
usuario). Ahora es `jwt.verify` en proceso más una caché en memoria, y `last_activity`
se persiste con write-behind. En el caso típico, autenticarse no toca la base.

La caché es local al proceso, y eso es lo que la hace correcta: login, logout, cambio de
rol y desactivación la invalidan de forma exacta e inmediata. **Con más de una
instancia, esto necesita Redis.** Es el supuesto que sostiene el diseño.

**`modules/padron/importer.js`.** El importador viejo hacía
`.on('data', async fila => await insertar(fila))`: sin pausar el stream, lanzaba miles
de INSERT en paralelo. Ahora es COPY a una tabla temporal con backpressure real. No
volver a insertar fila por fila.

**`modules/padron/service.js` → `CacheResultados`.** Los cinco endpoints de
`resultados/*` agregan sobre todo el padrón. Se cachean 60 s y **toda escritura de
relevamiento invalida el caché** — si agregás una escritura, invalidá.

**`public/` no le pide nada a ningún tercero.** Antes cada página cargaba Font Awesome
entero y Google Fonts desde dos CDN, y `resultados.html` sumaba Chart.js: sólo Font
Awesome eran 175 KB transferidos para usar 79 iconos de los ~2000 que trae. Ahora los
iconos son máscaras CSS con dibujos de Lucide (31 KB, **3,9 KB en Brotli**), Geist Sans y
Geist Mono se sirven desde acá y los gráficos son `microchart.js` (5 KB gzip). Hay un test que falla si
vuelve a aparecer un `<link>` a un CDN, porque son bytes que no controlamos y un punto
de falla fuera del VPS.

El markup sigue usando los nombres de Font Awesome 5 (`fa-save`, `fa-users-cog`) en sus
181 usos: la equivalencia con Lucide vive en `scripts/iconos-lucide.js`, así que cambiar
de set de iconos no toca ni una línea de HTML.

**`core/estaticos.js`.** `compression()` sigue montado para la API, que es dinámica,
pero los estáticos no se comprimen por request: `build-assets` deja un `.br` y un `.gz`
al lado de cada archivo y acá se entregan tal cual. El índice se arma una sola vez al
arrancar y **descarta todo comprimido más viejo que su fuente**: olvidarse del build
degrada a comprimir en vivo, nunca a servir contenido desactualizado.

El HTML referencia `archivo.css?v=<hash>`, y eso se cachea un año con `immutable`; el
HTML sigue en `no-cache`, que es lo que hace que un `?v=` nuevo se vea al instante. Una
visita repetida pasa de ~16 condicionales a un solo request. **El riesgo de esto es
editar un asset y no correr el build**: el `?v=` queda viejo y los navegadores que ya lo
tienen se quedan con la versión anterior un año. Por eso hay un test que compara cada
`?v=` contra el hash real del archivo.


