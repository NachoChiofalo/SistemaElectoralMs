# Plan de implementación

Qué está hecho y qué falta. Es la fuente de verdad del avance; la herramienta de tareas lo refleja.
Los ID son los del backlog anterior ([archivo](../archivo/BACKLOG.md)); desde 032 son nuevos. Un ID
no se reusa.

**Estados:** ✅ hecha (cerrada y con evidencia; si falta una comprobación, se dice en la fila) ·
🟡 en parte · vacío: pendiente. **SP:** story points (Fibonacci), estimados por Claude, **a validar**.

## Resumen

| Estado | Historias | SP |
|---|---|---|
| ✅ Hecha | 23 | 121 |
| 🟡 En parte | 7 | 55 |
| Pendiente | 25 | 123 |
| **Total** | 55 | 299 |

007 y 008 no se cuentan: las reemplazan 016 y 015.

## Épica 1. Plataforma y despliegue

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 032 | Monolito modular: un proceso, módulos, migraciones | `npm test` pasa; un módulo nuevo se monta con una línea en `modules/index.js` | 13 | — | ✅ | commits `9cd351c`…`4c1b8d1` |
| 004 | `build:assets` y tests en CI | El CI falla si el build deja cambios en `public/` o un test falla | 3 | — | ✅ | `6f327d7`. El CI solo corre en `main`/`master` (040) |
| 011 | Deuda conocida al día | Sin entradas falsas en la guía | 1 | — | ✅ | backlog 2026-10-07 |
| 042 | Resolver las marcas de conflicto de `.gitignore` | `.gitignore` sin `<<<<<<<`, `=======` ni `>>>>>>>`; las reglas que se querían siguen ignorando | 1 | — | ✅ | Marcas quitadas; ignora `.env.*` (salvo el ejemplo) y todo CSV |
| 040 | CI en verde y sobre la rama de trabajo | En un checkout limpio, `npm test` pasa sin regenerar assets y corre también en Node 20; fines de línea fijados en `.gitattributes`; el CI corre en `dev` y `main` | 3 | — | 🟡 | H3. QA-005 corregido, assets regenerados y fines de línea fijados en `.gitattributes`; falta el CI en `dev` (039) |
| 039 | Desplegar desde `main` y trabajar en `dev` | Render despliega `main`; existe `dev`; el CI corre en ambas; documentado en despliegue; `refactor/monolito-modular` ya no despliega | 5 | 040, 041, 043 |  | P2 |
| 044 | Lint y formato | `npm run lint` y la comprobación de formato pasan y corren en CI; el reformateo va en un PR aparte | 5 | 040 |  | propuesta de Fase 0 |
| 043 | Saber qué hay en producción | Anotado el commit desplegado, la salida de `migrate:status` y las variables (sin valores secretos); resuelto si el arranque migra solo | 2 | — |  | P3, P5 |

## Épica 2. Acceso, seguridad y auditoría

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 035 | Usuarios, sesión única, roles y auditoría | Lo descrito en [acceso](../funcional/acceso.md), con tests | 8 | 032 | ✅ | módulos `auth` y `auditoria` |
| 001 | Escapar los datos del votante | Ninguna interpolación de dato de usuario sin `escaparHtml`; hay test | 3 | — | ✅ | `test/escapado.test.js` |
| 002 | Sacar `unsafe-inline` de `script-src` | `script-src 'self'`; smoke de todas las pantallas sin errores de consola; snapshot sin diferencias | 8 | 001 | 🟡 | [spec](../../specs/002-csp-sin-unsafe-inline/spec.md): código hecho; faltan smoke de "eliminar detalle" y logout, y snapshot |
| G3 | Ciclo de vida de sesión | Logout con firma inválida no cierra nada; un login nuevo invalida el refresh anterior; refresh guardado como hash | 5 | 035 | ✅ | [spec](../../specs/G3-sesion-jwt/spec.md). Snapshot y smoke pendientes. FE-002 quedó fuera |
| G6 | Auditoría de solo inserción | La base rechaza `UPDATE` y `DELETE` sobre la auditoría, también en producción; `REFRESH` queda auditado | 3 | 035 | 🟡 | [spec](../../specs/G6-auditoria-inmutable/spec.md). ⏳ El backlog dice a la vez que se aplicó y que no (P5) |
| G8 | Política de contraseñas | 8 a 72 bytes, validado en servidor y formulario | 2 | — | ✅ | `users.service.js` |
| 029 | Producción con `NODE_ENV=production` | El arranque loguea `production` en JSON; un error 500 no devuelve detalle; variables revisadas contra `render.yaml` | 1 | 043 |  | ⏳ visto en logs del 2026-10-15 (P6) |
| 041 | Sacar de la vista pública los datos internos | Decidida la visibilidad del repositorio; si sigue público, sin usuarios reales, rutas locales ni detalle de vulnerabilidades en la punta ni en el historial | 2 | — |  | H1, P1 |

## Épica 3. Padrón y multiusuario

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 033 | Padrón: importar, buscar, relevar, condiciones, exportar | Lo descrito en [padrón](../funcional/padron.md), con tests | 13 | 032 | ✅ | módulo `padron` |
| 012 | Multiusuario sin pisarse | Versión obligatoria y 409; escritura parcial; una semana de uso medida para decidir 014 | 8 | 033 | 🟡 | [spec](../../specs/012-multiusuario/spec.md): desplegado según el backlog; faltan los pasos 3.5, 3.6 y snapshot |
| 013 | Serializar la importación | Una segunda importación simultánea recibe 409 | 2 | 033 | ✅ | `importer.js`, `migraciones.test.js` |
| G4 | Sanear "circuito" en pantalla | Ningún circuito se interpola sin escapar | 2 | 001 | ✅ | backlog 2026-10-07 |
| G5 | Integridad del DNI y la edad | Alta con DNI de 7 u 8 dígitos o 400; `CHECK` de rango; edad calculada desde el año de nacimiento | 3 | 033 | ✅ | `service.js`, `006_check_rangos.sql`; DB-005 cerrado el 2026-10-07 |
| 037 | Padrón: salto de página, filtro por dirección e inicial | Los filtros y la paginación funcionan en escritorio y móvil | 3 | 033 | ✅ | `cbcc34f`, `dbd1302`, `5ba9b48` |
| 026 | La pantalla no contradice al servidor | Una versión por DNI y escrituras en fila; prueba de Playwright del circuito; una semana sin 409 propio | 5 | 012 | 🟡 | [spec](../../specs/026-pantalla-coherente-con-servidor/spec.md): cliente hecho; faltan prueba (tarea 6) y verificación (7) |
| 030 | La paginación no pide páginas de más | `irAPagina` ignora páginas fuera de `1..total`, la actual y la ya pedida; test con "Anterior" deshabilitado | 2 | — | ✅ | `PadronComponent.js`; `padron.e2e.js` y `frontend-regresiones.test.js`. Sin desplegar |
| 028 | Avisar que hay versión nueva | Si cambian los assets, una pestaña abierta muestra un aviso no bloqueante, nunca recarga sola; hay test | 3 | — |  |  |
| 027 | Diagnosticar un reporte sin depender del relato | El log marca `propio: true` en un 409 propio; cada respuesta lleva `X-Request-Id` visible en el error; guía de diagnóstico | 3 | — |  |  |
| 014 | Señal de presencia en la ficha | Se ve quién tiene la ficha abierta sin bloquear; una pestaña cerrada no la deja marcada | 5 | 012 (dato del paso 3.6), 026 |  | Se decide con datos |
| 025 | Caracteres rotos en domicilios | Causa identificada; los domicilios quedan bien sin perder relevamientos | 2 | — |  |  |
| 006 | Encabezado fijo en la tabla | Verificado a mano en anchos escritos en su spec, sin ocultar columnas | 2 | — |  | Se probó y se revirtió |
| 009 | Paginación keyset | Mismo comportamiento sin `OFFSET`; snapshot antes y después | 5 | — |  | Disparador: padrón diez veces mayor |

## Épica 4. Resultados

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 034 | Resultados por opción, sexo, edad y circuito | Lo descrito en [resultados](../funcional/resultados.md) | 8 | 033 | ✅ | `resultados/*` |
| 019 | Apellidos repetidos | Endpoint `por-familia` y bloque a pedido | 2 | 034 | ✅ | [spec](../../specs/019-familias-por-apellido/spec.md) |
| 038 | Los fallecidos no cuentan | Ningún total, porcentaje ni mapa incluye fallecidos, salvo su contador | 2 | 034 | ✅ | `4fc5f15` |

## Épica 5. Elección

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 017 | Armado de listas | Criterios de la spec | 5 | 032 | ✅ | [spec](../../specs/017-armado-listas/spec.md). Snapshot pendiente |
| 015 | Comicio: mesas, votos y métricas | Criterios de la spec | 13 | 033 | ✅ | [spec](../../specs/015-modulo-comicio/spec.md). Reemplaza a 008 |
| 016 | Fiscales con calendario por mesa | Criterios de la spec | 8 | 015 | ✅ | [spec](../../specs/016-fiscales-calendario/spec.md). Reemplaza a 007 |
| G1 | Carreras en votos y asignaciones | Dos pedidos concurrentes no crean rangos ni franjas superpuestas | 5 | 015, 016 | ✅ | [spec](../../specs/G1-comicio-fiscales-carreras/spec.md). Snapshot pendiente |
| G2 | Borrados que no destruyen historial | Borrar mesa o comicio con votos o fiscales responde 409 | 3 | 015 | ✅ | `68657cc`, `2742487` |
| G7 | Votos nunca negativos | `CHECK` en la base | 1 | 015 | ✅ | `005_checks_no_negativos.sql` |
| 020 | Pronósticos por mesa | A definir: su spec empieza por qué se pronostica y con qué | 8 | 015, 018, 022 |  | ⏳ sin alcance |

## Épica 6. Territorio

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 018 | Mapa por manzana y radio censal (etapa 1) | Criterios de la spec, verificados en producción | 13 | 033 | 🟡 | [spec](../../specs/018-mapa-por-manzana/spec.md): código hecho; tareas 8.1 a 8.5 sin marcar (⏳ P5) |
| 022 | Corroborar los radios censales como barrio | Revisados con alguien de la localidad; si no sirven, CSV manzana→barrio | 2 | 018 |  | P12 |
| 023 | Ciclo de vida de las capas y licencia | Uso comercial confirmado por escrito; refresco sin cambiar ids; paso de carga en el alta | 5 | 018, 021 |  | P16 |
| 024 | Mapa etapa 2 | Manzanas visitadas con versión y 409; accesos por rol definidos sin deducción por resta; asignación manual y alias auditados | 13 | 018, 022 |  | Requiere spec |

## Épica 7. Instancias

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 021 | Una instancia aislada por cliente | Opciones configurables, nombre de la localidad, instancia demo, herramientas y runbooks para varias bases | 13 | 043 | 🟡 | [spec](../../specs/021-instancia-por-municipio/spec.md): opciones configurables hechas; D1–D7 abiertas (P4) |

## Épica 8. Frontend y calidad

| ID | Historia | Criterios de aceptación | SP | Depende de | Estado | Evidencia / nota |
|---|---|---|---|---|---|---|
| 036 | Rediseño visual y componentes accesibles | Contraste, teclado y sin scroll horizontal según [diseño](../tecnico/diseno.md) | 13 | — | ✅ | `daec6d3`…`b1055f2` |
| 005 | Unificar clases CSS duplicadas | Ninguna página carga dos definiciones de `.stat-card` | 3 | — | ✅ | `frontend-regresiones.test.js` |
| 003 | Tests de integración contra PostgreSQL real | Comicio y fiscales cubiertos por HTTP contra base real, en CI | 5 | — | 🟡 | `migraciones.test.js` cubre el resto |
| 046 | E2E en el CI | Los recorridos del [plan de testing](plan-testing.md) y `verificar-*` corren en cada PR contra una base descartable | 8 | 040 |  | Plan de testing |
| 047 | Prueba de carga de resultados | Tiempos de `resultados/*` medidos con un padrón sintético y un objetivo acordado | 3 | — |  | ⏳ falta el objetivo |
| 048 | Corregir los hallazgos de QA de severidad alta | QA-001, QA-005, QA-006, QA-007, QA-008, QA-009, QA-012, QA-013, QA-014, QA-015: revisados, corregidos o descartados por escrito; su test pasa sin `todo` | 13 | 043 | 🟡 | [Hallazgos](../qa/hallazgos.md). QA-001, 005 a 009 y 012 a 015 corregidos, sin desplegar ni revisar |
| 049 | Corregir los hallazgos de QA restantes | Cada QA medio o bajo queda corregido o descartado con motivo | 8 | 048 | 🟡 | [Hallazgos](../qa/hallazgos.md). QA-002 a 004, 010, 011, 017, 018 y 020 a 022 corregidos, sin desplegar; 019 en parte (sin límite de pedidos); falta 016 |
| 031 | Entender los reinicios en Render | Causa identificada con los eventos de Render y documentada | 1 | 043 |  |  |
| 010 | Sesiones en Redis | Invalidación exacta con dos instancias | 8 | — |  | Solo si se corren dos instancias |
| 045 | Hallazgos abiertos de la revisión de código | Cada abierto de [hallazgos](../qa/hallazgos.md) queda cerrado o descartado con motivo | 13 | — | 🟡 | Reverificados el 2026-12-31: quedan 25 abiertos y 4 en parte tras corregir FE-015, FE-037 y BE-036 ([hallazgos](../qa/hallazgos.md#reverificación-2026-12-31)) |

## Orden propuesto

Trabaja una persona: no hay reparto entre desarrolladores ni sprints con fecha. Se avanza por
tandas, sin empezar una con la anterior a medias. Es una propuesta: la prioridad la decidís vos.

| Tanda | Historias | Para qué |
|---|---|---|
| 1. Riesgo abierto | 041, 043, 048, 029, G6 | Exposición pública y producción sin confirmar |
| 2. Base de trabajo | 042, 040, 039 | CI en verde y ramas `dev`/`main` |
| 3. Cerrar lo empezado | 026, 012, 002, 018, 003 | Terminar antes de abrir |
| 4. Operación multiusuario | 030, 028, 027, 025 | Fallas vistas en uso real |
| 5. Segundo cliente | 021, 022, 023 | Antes de vender otra localidad |
| Después | 046, 047, 044, 045, 014, 024, 020, 006 | |
| Con disparador | 009, 010, 031 | Solo si aparece el caso |

## Definición de "Hecho"

- Criterios de la historia verificados; lo que no se pudo, escrito en la fila.
- Tests nuevos para el comportamiento nuevo, y `npm test` en verde.
- `npm run build:assets` si se tocó `public/`.
- Migraciones idempotentes y aplicadas en el orden de [despliegue](../tecnico/despliegue.md).
- En el mismo cambio: funcional, contexto, ADR o `CLAUDE.md` de carpeta que correspondan.
- Sin secretos ni datos personales; sin atribución a Claude.
- Fila marcada. El resumen se actualiza en un cambio aparte.

## Riesgos

| Riesgo | Afecta | Mitigación |
|---|---|---|
| No hay staging: se prueba contra bases descartables y se despliega a producción | 018, 021, G6 | Instancia demo (021); backup antes de migrar |
| Una sola persona | todo | Spec y documentación al día |
| El estado real de producción no está confirmado | 018, 021, 029, G6 | 043 primero |
| Cambiar la rama de despliegue puede dejar caído el servicio | 039 | Hacerlo sin usuarios activos, con la anterior lista para volver |
| Sin licencia declarada para los datos del mapa | 018, 023, 024 | Consultar antes de venderlo |

## Pendientes que bloquean

| Pendiente | Bloquea |
|---|---|
| P1 (repositorio público) | 041, 039 |
| P3, P5 (producción) | cierre de G6 y 018; 029, 039 |
| P4 (D1–D7 de 021) | 021, 023 |
| P11 (permisos sin uso) | nada todavía |
| P12 (radios censales) | 020, 024 |
| P13, P14 (concurrencia y borrado en elección) | pueden generar historias nuevas |

## Agregar una historia

Próximo ID libre (050), en la épica que corresponda, con SP y estado vacío. Los criterios se afinan
en la spec al tomarla. Un hallazgo nuevo de revisión de código va a [hallazgos](../qa/hallazgos.md).

## Reflejo en la herramienta de tareas

**No se creó ningún ticket.** Falta elegir Trello o Jira y tu aprobación. El plan manda: la
herramienta se actualiza desde acá, y nunca se borra una tarjeta.

| Plan | Trello (lista) | Jira (estado) |
|---|---|---|
| vacío | Pendiente | To Do |
| 🟡 con trabajo en curso | En curso | In Progress |
| 🟡 con código hecho, falta comprobar | Falta verificar | In Review |
| ✅ | Hecho | Done |

Título `[ID] Historia`; descripción con criterios, dependencias y enlace a la spec; épica como
etiqueta (Trello) o Epic (Jira); SP en el título (Trello) o en su campo (Jira). Con Trello se
cargarían las historias 🟡 y pendientes; las hechas quedan solo acá.
