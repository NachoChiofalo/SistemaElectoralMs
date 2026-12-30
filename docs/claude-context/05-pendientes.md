# Pendientes

Lo sin confirmar o sin resolver. Las historias están en el
[plan](../gestion/plan-implementacion.md) y acá no se repiten. Los `H#` se detallan en
[analisis-inicial.md](../analisis-inicial.md).

## Urgentes

| ID | Pendiente |
|---|---|
| P1 | El repositorio es público y expone datos internos (H1). No se recuerda por qué es público; falta decidir si pasa a privado |
| P6 | ⏳ Según el ítem 029, producción corría con `NODE_ENV=development`. Sin verificar el estado actual |
| P7 | CI fallaría: los `?v=` versionados son hashes de contenido con CRLF (H3); un test falla sin regenerar assets |
| P8 | `.gitignore` tiene marcas de conflicto de merge sin resolver (H5) |

## Producción y despliegue

| ID | Pendiente |
|---|---|
| P2 | Pasar el despliegue a `main` y crear la rama `dev` |
| P3 | ⏳ `render.yaml` corre la migración al arrancar (`dockerCommand`), pero la regla escrita dice que el servicio real usa el `CMD` del Dockerfile y no migra. Confirmar en Render cuál rige |
| P4 | ⏳ Instancia por cliente (021): la spec sigue en borrador con D1–D7 abiertas; falta la instancia demo |
| P5 | ⏳ Qué migraciones están aplicadas y qué código está desplegado en producción (G6, 018, 021) |

## Contradicciones entre fuentes

| ID | Pendiente |
|---|---|
| P9 | La decisión D6 de la spec 021 recomienda que las opciones las fije el desarrollador; el código tiene una pantalla de Configuración para el administrador, y así lo dice la regla R-10 |
| P10 | ⏳ El backlog anterior decía a la vez que G6 se aplicó en producción y que no. Las demás contradicciones de estado se resolvieron en el plan |
| P21 | Los story points del plan son una estimación sin validar |
| P22 | ⏳ R-13: condiciones especiales, votantes por mesa, participación y contadores del mapa incluyen fallecidos, según lectura del código. Definir si la regla los alcanza |
| P23 | ⏳ R-10: una migración siembra dos opciones con nombre de partido y el máximo de 10 se controla solo en el servicio. Definir si es una excepción |
| P24 | ⏳ Preguntas sin regla escrita que dejó la [matriz de QA](../qa/matriz.md#preguntas) |
| P25 | ⏳ `06-api-y-datos.md` dice que el logout no exige token; sin cabecera responde 401 y un test lo afirma. Definir cuál es el esperado |
| P26 | ⏳ Privacidad: Resultados muestra opción política en grupos muy chicos (apellido desde 2 personas; circuito, edad y condiciones sin umbral), también a quien no ve el padrón. R-15 solo cubre el mapa. Definir si lleva umbral |

## Preguntas de negocio

| ID | Pendiente |
|---|---|
| P11 | Los permisos `resultados.export`, `padron.export` y `admin.roles` existen pero ninguna ruta los usa. ¿Se conservan? |
| P12 | ¿Sirven los radios censales como "barrio"? (ítem 022) |
| P13 | Cargar votos de una mesa reemplaza lo anterior sin control de versión: dos personas sobre la misma mesa se pisan. ¿Es aceptable? Lo mismo en listas, comicios y fiscales |
| P14 | Borrar un fiscal borra sus asignaciones sin avisar, mientras que una mesa con asignaciones no se puede borrar. ¿Es lo querido? |
| P15 | Las condiciones especiales se guardan sin `version` (decisión escrita); ¿sigue siendo aceptable? |
| P16 | Refresco de capas, alta de localidad y licencia de los datos del mapa (ítem 023) |

## Calidad

| ID | Pendiente |
|---|---|
| P17 | `verificar-componentes.js` dio 89/90 (tabla de Resultados con desplazamiento), con datos sintéticos; confirmar en la máquina de desarrollo |
| P18 | La paginación del padrón pide páginas fuera de rango (ítem 030) |
| P19 | ⏳ Los 126 [hallazgos](../qa/hallazgos.md) no se reverificaron contra el código |
| P20 | Comentarios en `src/`, `test/` y `scripts/` todavía apuntan a las rutas viejas de `docs/` (no se tocó código) |
