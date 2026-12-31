# Hallazgos de la revisión de código

Estado de los 126 hallazgos `FE-`, `BE-`, `DB-` y grupos `Gx`. ⬛ cerrado · 🟢 en parte · sin
marca: abierto. Reverificados contra el código el 2026-12-31 ([resultado](#reverificación-2026-12-31));
los abiertos se toman con la historia 045 del [plan](../gestion/plan-implementacion.md). Los relatos
de cada grupo son los originales y describen el momento en que se escribieron.

El detalle de cada uno (impacto y solución propuesta) está en los originales, que dicen "nada
corregido" porque no se actualizaron: [frontend](../archivo/BACKLOG-FRONTEND.md),
[backend](../archivo/BACKLOG-BACKEND.md), [base de datos](../archivo/BACKLOG-DB.md).

## Formato de un hallazgo nuevo

Los de QA van en la sección "Hallazgos de QA" (más abajo), con ID `QA-001`:
**estado** (nuevo, revisado, corregido, descartado), **severidad propuesta** (crítica, alta, media,
baja), regla que incumple, archivo y línea, pasos para reproducir, esperado y obtenido, y el test que
lo deja como fallo conocido. No se corrige hasta que una persona lo revise.

## Hallazgos de QA

Corregidos: QA-001 a QA-015, QA-017, QA-018 y QA-020 a QA-022, y en parte QA-019 (sigue sin límite de pedidos) (los que tenían test ya no llevan `todo`; la columna "Qué pasa" describe el estado anterior). El resto, sin corregir. QA-001 a QA-011 se reprodujeron contra PostgreSQL local el 2026-12-30 y quedan como
fallos conocidos (`todo`): QA-001 a QA-005 en `test/qa/` (fase 3 del
[plan de testing](../gestion/plan-testing.md), por HTTP) y QA-006 a QA-011 en `test/e2e/` (fase 4, en
Chromium). Pasos de cada uno: el cuerpo del test citado.

QA-012 a QA-022 son de la auditoría de seguridad y privacidad (fase 5). ⏳ Salen de leer el código: no se
ejecutó nada ni hay test que los reproduzca.

| ID | Estado | Severidad propuesta | Escenario | Qué pasa (esperado → obtenido) | Dónde | Cómo se comprobó |
|---|---|---|---|---|---|---|
| QA-001 | corregido (2026-12-30, sin revisar) | alta | ACC-29 | Un cambio de rol rige en el pedido siguiente → las rutas por permiso siguen usando los permisos del token anterior | `core/security/sessions.js`, `auth/users.service.js` | Test `test/qa/sesion-y-usuarios.test.js:133-143`: tras pasar de encargado a consultor, el mismo token recibe 200 en `GET /api/padron/votantes`. El cambio de estado y la salida del rol administrador sí rigen (`:110-131`) |
| QA-002 | corregido (2026-12-31, sin revisar) | media | PAD-47 | El estado del padrón responde → falla porque falta pasar las opciones | `padron/service.js` (`estado`) | Test `test/qa/relevamientos.test.js:232-243`: `GET /api/padron/estado` responde 500 (`TypeError` en `porOpcion`). `/health` usa el mismo método; el test corta antes de pedirlo |
| QA-003 | corregido (2026-12-31, sin revisar) | baja | ACC-16 | El error de login no revela si la cuenta existe → una cuenta inactiva recibe otro mensaje | `auth/service.js` | Test `test/qa/sesion-y-usuarios.test.js:165-176`: con clave mala, la cuenta inactiva recibe 403 "Usuario inactivo" y una inexistente 401 "Credenciales invalidas" |
| QA-004 | corregido (2026-12-31, sin revisar) | media | ACC-28 | Nadie se desactiva a sí mismo → la edición de usuario no tiene la protección de la ruta de estado | `auth/routes.js` | Test `test/qa/sesion-y-usuarios.test.js:154-163`: `PUT /api/users/<propio>` con `activo:false` responde 200 y la cuenta queda desactivada. La ruta de estado sí lo rechaza (`:145-152`) |
| QA-005 | corregido (2026-12-30, sin revisar) | alta | — | `npm test` corre en el CI (Node 20) → Node 20 no expande el patrón entre comillas y no encuentra ningún test | `package.json`, `.github/workflows/deploy.yml` | Ejecutado con Node 20.20.2: `Could not find` |
| QA-006 | corregido (2026-12-30, sin revisar) | alta | PAD-22, PAD-14 (R-11) | Una escritura manda solo los campos editados → el panel manda siempre teléfono y observación; tras un 409, "Guardar lo mío igual" repone el teléfono viejo sobre el que cargó otra persona | `public/src/components/PadronComponent.js` (`guardarPanel`, `mostrarConflicto`) | Tests en `test/e2e/padron.e2e.js`, "R-11: ..." (2): A edita solo la observación, B carga un teléfono, A elige "Guardar lo mío igual" y el teléfono de B desaparece |
| QA-007 | corregido (2026-12-30, sin revisar) | alta | PAD-26 | Ante un 500, aviso claro y sin datos perdidos → un 500 de `POST detalle-votante` se trata como éxito: dice "Ficha guardada", cierra el panel y las condiciones marcadas se pierden | `public/src/services/ApiService.js` (rama 500 de `detalle-votante`, pensada para la lectura) y `guardarPanel`, que no mira la respuesta | `test/e2e/red.e2e.js`, "PAD-26 500 al guardar las condiciones". Por lectura, un 404 de esa ruta hace lo mismo (no probado) |
| QA-008 | corregido (2026-12-30, sin revisar) | alta | PAD-26, S026 | Nunca informar como guardado lo que no se guardó → una escritura rechazada con 429 dice "Ficha guardada" (panel) o "Relevamiento actualizado" (tabla) y deja marcada la opción | `ApiService.request` (rama 429 devuelve `success:false` sin lanzar); `guardarPanel` y `cambiarOpcionPolitica` no lo miran | `test/e2e/red.e2e.js`, "S026: ... 429" (2), con la respuesta 429 interceptada. E2E-08 no nombra el 429 |
| QA-009 | corregido (2026-12-30, sin revisar) | alta | ACC-19 (R-04) | Un segundo login cierra la primera sesión y solo esa → cuando la primera recibe el 401, el cliente llama a logout con su token viejo y el servidor borra la sesión **nueva** (y sus refresh tokens) | `ApiService.request` (401 → `authService.logout()`); `auth/repository.js` `cerrarSesion` borra por usuario, no por `jti` | `test/e2e/sesion.e2e.js`, "E2E-03 / R-04: ..." (al guardar y al recargar): el token nuevo pasa de 200 a 401. Por lectura, la verificación cada 5 min de la pestaña vieja lo dispara sola |
| QA-010 | corregido (2026-12-31, sin revisar) | baja | ACC-12 | Cada rol ve solo lo permitido → el menú muestra "Resultados" al encargado y "Padrón" al consultor (al entrar no reciben datos) | `public/src/components/NavbarComponent.js` (`NAV_ITEMS` sin permiso) | `test/e2e/permisos.e2e.js`, "ACC-12: el menu de ... es exactamente" (2) |
| QA-011 | corregido (2026-12-31, sin revisar) | baja | ELE-10, ELE-11 (R-20) | No se borran comicios ni mesas con votos o fiscales → la confirmación dice que se borran "también sus votos cargados y fiscales asignados"; el servidor lo rechaza | `public/src/components/ComicioComponent.js` (`eliminarMesa`, `eliminarComicio`) | `test/e2e/comicio.e2e.js`, "R-20: el aviso de confirmacion" (solo se prueba el de mesa; el de comicio, por lectura) |
| QA-012 | corregido (2026-12-31, sin revisar) | alta | ACC (cierre por inactividad), Q3 | La sesión se cierra por inactividad → el cierre borra la sesión activa pero no el refresh token, y el cliente renueva solo cuando además venció el access token: la sesión puede volver sin pedir contraseña | `core/security/sessions.js:149-156`, `auth/service.js:139-147`, `auth/repository.js:87-102`, `public/src/services/ApiService.js:63-67` | ⏳ Lectura. Para reproducir en local: dejar una sesión inactiva más que el límite y que el access token esté vencido, y volver a abrir el panel. La regla de renovación tras inactividad está sin definir (Q3) |
| QA-013 | corregido (2026-12-31, sin revisar) | alta | ACC-29, Q4 | Cambiar o resetear la clave se aplica en el próximo pedido → solo se vacía la caché; la sesión activa y su refresh token siguen valiendo, así que resetear la clave no saca a quien ya estaba adentro | `auth/users.service.js:130-165`, `auth/repository.js:201-207` | ⏳ Lectura. Iniciar sesión, resetear la clave desde el administrador y repetir un pedido con la sesión anterior. Qué significa "se aplica" está sin definir (Q4) |
| QA-014 | corregido (2026-12-31, sin revisar) | alta | BE-036 (figura cerrado, sigue abierto en parte) | El cuerpo de las rutas de login se limita antes de autenticar → el límite chico cubre un solo formato; el resto admite el límite general, se procesa antes del límite de pedidos y el nombre de usuario no tiene tope de largo y queda retenido en memoria. Riesgo de caída del servicio sin sesión | `core/app.js:115-120` y `:142-152`, `auth/routes.js:23-32` | ⏳ Lectura. Verificar solo en local, con un test del límite por cada formato de cuerpo que acepta la aplicación |
| QA-015 | corregido (2026-12-30, sin revisar) | alta | — | Sin dependencias de producción con fallos conocidos → `npm audit --omit=dev` informa 7, todas con arreglo disponible. Exposición por lectura: `compression`, `body-parser` y `express`/`qs` se alcanzan sin sesión; `multer` solo con `padron.edit`; `proxy-addr` (crítica) no con `TRUST_PROXY` numérico, que es el valor por defecto y el de `render.yaml`; `semver` no recibe datos del usuario | `package.json`, `package-lock.json`, `core/app.js:109,119-120`, `padron/routes.js:35-46,313` | `npm audit` lo ejecutó quien pidió la auditoría; la exposición es ⏳ lectura. El paso de auditoría del CI (`deploy.yml:63-64`) fallaría |
| QA-016 | nuevo | media | ACC (límite de intentos), auditoría (IP) | La IP que usan el límite de login y la auditoría es la del cliente → se confía siempre en un salto de proxy: sin proxy delante (imagen o compose directo) la IP la elige el cliente, y con más de uno sería la de un proxy | `core/config.js:142`, `auth/routes.js:30`, `auditoria/service.js:68-73` | ⏳ Lectura. Falta comprobar cuántos proxies hay delante en el despliegue real |
| QA-017 | corregido (2026-12-31, sin revisar) | media | ACC (exportaciones auditadas) | Toda exportación queda auditada → se audita solo si termina entera; si se corta a mitad, lo ya descargado no deja registro | `padron/exporter.js:70-82,117-119`, `padron/routes.js:340-348` | ⏳ Lectura. Con un padrón sintético de varios lotes, cancelar la descarga y consultar la auditoría |
| QA-018 | corregido (2026-12-31, sin revisar) | baja | — (sin regla escrita) | El log de acceso guarda la URL completa: DNI en la ruta y, en el listado, nombre, domicilio y filtro de opción buscados. No se registran cuerpos (ni teléfono ni opción cargada) | `core/logger.js:85`, `padron/service.js:286-292` | ⏳ Lectura. Buscar un votante sintético y mirar la salida del proceso |
| QA-019 | corregido en parte (2026-12-31, sin revisar) | baja | — (sin regla escrita) | `/health` es público y sin límite de pedidos: consulta la base en cada llamada, muestra estado interno y, si la base falla, el mensaje crudo del error | `core/app.js:123-140` | ⏳ Lectura. En local, apuntar a una base inexistente y pedir `/health` |
| QA-020 | corregido (2026-12-31, sin revisar) | baja | ACC (login fallido auditado) | Todo login fallido queda auditado → con un nombre de usuario más largo que la columna, el registro se rechaza y solo queda un error en el log | `auditoria/migrations/001_esquema_auditoria.sql:13`, `auth/service.js:40-48`, `auditoria/service.js:18-27` | ⏳ Lectura. Login fallido con un usuario de más de 100 caracteres y consultar la auditoría |
| QA-021 | corregido (2026-12-31, sin revisar) | baja | ACC (cambios de usuarios auditados) | La edición del propio nombre y correo no se audita ni valida tipo o largo | `auth/routes.js:99-103`, `auth/users.service.js:43-47` | ⏳ Lectura. `PUT /api/users/profile` y consultar la auditoría |
| QA-022 | corregido (2026-12-31, sin revisar) | baja | R-02, P1 | El repositorio es público → `.gitignore` no excluye `.env.production`, `.env.development` ni `.env.test`, y no excluye ningún CSV pese a su propio comentario: un padrón exportado dentro del árbol se podría versionar. Hoy no hay CSV en el árbol | `.gitignore:8-13,70-73` | ⏳ Lectura. `git check-ignore` con esos nombres |

## Hallazgos críticos de la revisión de código (FE/BE/DB)

Mismo criterio de agrupación que el resto de esta sección: un hallazgo se agrupó en `Gx`
cuando dos o más backlogs de capa describían el mismo flujo visto desde un lado distinto.
Detalle completo (impacto, sugerencia de solución) en el backlog de origen indicado por
el prefijo del ID.

**⬛ G1 — Comicio: condiciones de carrera en la carga de votos y la asignación de fiscales**
*(Bug/Diseño · Frontend, Backend, Base de datos · FE-001, FE-009, BE-009, BE-026, DB-007,
DB-008, DB-019)*

En el frontend, `ComicioComponent` no protege contra que dos fetches de mesas/fiscales
distintas resuelvan fuera de orden, y termina guardando los votos o la caché de
asignaciones de una mesa bajo el id de otra (FE-001, FE-009). En el backend, la
validación de que una mesa/fiscal no se solape con otra es un check-then-insert sin
transacción ni lock (BE-009, BE-026) — la misma carrera, del lado del servidor. En el
esquema, `fiscal_asignaciones` admite un `EXCLUDE constraint` de Postgres que cerraría
esa carrera de raíz (DB-008); el rango de mesa depende de una columna mutable de
`padron.votantes` (DB-007) y no tiene `ON DELETE` explícito hacia esa tabla (DB-019).
Arreglar sólo una capa no cierra la carrera del lado de la otra; el `EXCLUDE constraint`
es la corrección de fondo, el fix de frontend sigue siendo necesario para la experiencia
de usuario.

**Implementado y verificado contra producción (2026-09-23).** FE-001/FE-009: `abrirModalVotos` y
`cargarAsignacionesMesa` en `ComicioComponent.js` ahora descartan una respuesta tardía
si mientras tanto se abrió otra mesa — verificado en un navegador real contra
producción, no solo por test. BE-026/DB-008: `fiscal_asignaciones` tiene dos `EXCLUDE
constraint` (`btree_gist`) que cierran el solapamiento de raíz, con el código Postgres
`23P01` mapeado a 409 en `core/errors.js`; probado insertando filas conflictivas por
SQL directo contra producción (con `ROLLBACK`) y como test permanente en
`test/migraciones.test.js`. BE-009: `crearMesa`/`actualizarMesa` corren la validación de
rango y el insert/update dentro de una misma transacción, bajo
`pg_advisory_xact_lock(namespace, comicioId)` — lock por comicio, no global. DB-019: las
FK de `elecciones.mesas` hacia `padron.votantes` ahora declaran `ON DELETE RESTRICT`
explícito. Las cinco migraciones nuevas (`fiscales/002`, `comicio/004`) están aplicadas
en producción. `npm test`: 209/209. Spec, plan y tareas en
[specs/G1-comicio-fiscales-carreras/](../../specs/G1-comicio-fiscales-carreras/spec.md).

Las tres verificaciones de concurrencia HTTP real que habían quedado bloqueadas
(fiscales concurrentes, el caso "limpio" de mesas nuevas compitiendo entre sí, y que dos
comicios no se bloqueen entre sí) se completaron en un reintento posterior — las tres
contra producción, la última probando el `pg_advisory_xact_lock` de forma aislada sin
tocar ninguna tabla. Quedaron algunas filas de prueba sin poder borrar (borrado
bloqueado por el sandbox): mesas 31 y 41 en el comicio "Prueba2", y una asignación de
fiscal en su mesa 1 — se borran a mano desde la UI si no se las quiere dejar (detalle en
`tareas.md`).

**Pendiente de cerrar del todo**: solo el snapshot de contrato antes/después
(`scripts/api-snapshot.js`) — no hay ninguna línea de base previa en el repo con la cual
comparar (mismo bloqueo que dejó pendiente G3), y el script necesita credenciales reales
que la sesión no maneja. Comando exacto pasado al usuario para correr con `!`. Detalle en
`tareas.md` (Paso 6) y `spec.md`.

DB-007 quedó fuera de alcance de este ítem a propósito (no es una condición de carrera
entre requests, sino una redefinición silenciosa del límite de una mesa disparada por
una reimportación de padrón — una decisión de producto distinta, ver el razonamiento
completo en la spec); sigue como hallazgo Alta suelto hasta que se decida tratarlo
aparte.

**🟢 G3 — Ciclo de vida de sesión: el token queda expuesto y no se invalida correctamente**
*(Seguridad · Frontend, Backend, Base de datos · FE-002, FE-012, BE-001, BE-002, DB-002)*

El frontend guarda el JWT y los datos de rol en `localStorage`, legible por cualquier
script si hay XSS (FE-002), y duplica el `setInterval` de verificación de token en cada
login sin limpiar el anterior (FE-012). En el backend, `logout` no verifica la firma del
JWT — cualquiera puede fabricar un token con el `id` de otro usuario y forzarle el cierre
de sesión (BE-001) — y un login nuevo no invalida los refresh tokens del dispositivo
anterior, eludiendo la "sesión única" documentada como regla dura (BE-002). En el
esquema, el refresh token se guarda en texto plano (DB-002): si la tabla se filtra, es
equivalente a filtrar credenciales activas. Son cuatro puntos débiles de la misma cadena
de confianza (cliente → verificación → persistencia del secreto); corregir sólo uno deja
los otros tres como vía de explotación equivalente.

**Resuelto** — BE-001, BE-002, DB-002 y FE-012, no FE-002 (mover el token fuera de
`localStorage` quedó fuera de alcance, ver más abajo). `logout()` ahora verifica la
firma del JWT (ignorando sólo la expiración) antes de tocar `refresh_tokens`/
`active_sessions`; `abrirSesion()` borra los refresh tokens previos del usuario en la
misma transacción en la que crea el nuevo, así que uno de una sesión ya reemplazada no
puede revivirla; `refresh_tokens.token` pasa a guardar un hash SHA-256 en vez del valor
crudo. `AuthService.login()` (frontend) limpia el intervalo de verificación anterior
antes de crear uno nuevo. Migración `004_hash_refresh_tokens.sql` (purga los refresh
tokens viejos en texto plano) aplicada en producción. Spec, plan y tareas en
[specs/G3-sesion-jwt/](../../specs/G3-sesion-jwt/spec.md).

**Fuera de alcance, con su propio ítem pendiente**: FE-002 (mover el JWT de
`localStorage` a una cookie `httpOnly`) es un cambio de arquitectura de transporte
(CORS con credenciales, protección CSRF nueva), no un ajuste del ciclo de vida de
sesión — ver el razonamiento completo en la spec.

**Pendiente de cerrar del todo**: el snapshot de contrato antes/después y el smoke
manual contra el servidor real (`tareas.md`, paso 7.2/7.3) — bloqueados por falta de
credenciales del sistema en la sesión que lo implementó, mismo bloqueo que dejaron
pendiente 002 y 017.

**🟢 G6 — Auditoría: la inmutabilidad no está garantizada y hay eventos que no se registran**
*(Seguridad/Mantenibilidad · Backend, Base de datos · DB-003, BE-016, DB-016, DB-033)*

La tabla de auditoría no tiene ningún trigger, `REVOKE` ni política que impida un
`UPDATE`/`DELETE` directo a nivel de motor — hoy la "inmutabilidad" depende sólo de que
`repository.js` no exponga esos métodos (DB-003). El refresh de sesión no genera ningún
evento de auditoría, pese a que reemplaza una sesión igual que un login (BE-016) — un
vector real de "sesión que reemplaza a otra" (ver G3) queda invisible para cualquier
investigación forense. El esquema tampoco valida que `usuario_id` corresponda a un
usuario real (DB-016) ni restringe el vocabulario de `operacion`/`entidad` (DB-033). El
problema central (DB-003) es que la garantía de inmutabilidad no existe donde debería —a
nivel de base—; los otros tres reducen la utilidad de esa auditoría aun si se blindara el
motor.

**Implementado y verificado contra Postgres real descartable (2026-10-07), sin aplicar en
producción.** Migración `auditoria/002_inmutabilidad.sql` (trigger `BEFORE UPDATE OR DELETE`,
`REVOKE UPDATE, DELETE`, `CHECK` de mayúsculas en `operacion`/`entidad`, comentario sobre
`usuario_id` sin FK) y evento `REFRESH` en `AuthService.renovar()`. `npm test` 221/221 con
`DATABASE_URL_TEST`. **Falta sólo el paso 6 de `tareas.md`: correr la migración en
producción, que requiere confirmación** (no hay staging). Spec en
[specs/G6-auditoria-inmutable/](../../specs/G6-auditoria-inmutable/spec.md).

| ID | Título | Categoría | Capas afectadas |
|---|---|---|---|
| ⬛ DB-001 | Backup sin cifrar con PII y hashes en carpeta sincronizada a la nube | Seguridad | Base de datos |

**DB-001 resuelto (2026-09-23).** No era un defecto de código: `respaldo-pre-migracion-2026-09-19/`
—al lado de `microservicios/`, dentro del `OneDrive\Desktop` sincronizado a la nube—
tenía 7 CSV sin cifrar con hashes bcrypt reales de las cuentas activas y PII completa de
votantes. Se movió comprimido y cifrado (`tar` + `gpg --symmetric AES256`) a
`C:\Users\juani\backups-electoral-privado\` (fuera de cualquier carpeta sincronizada),
verificado byte a byte contra el original antes de borrar el texto plano de la carpeta
de OneDrive. La passphrase quedó sólo en la conversación donde se generó — pendiente
que el usuario la guarde en un gestor de contraseñas; sin ella el backup cifrado no
sirve para nada.


## Hallazgos de severidad alta de la revisión de código (FE/BE/DB)

**🟢 G2 — Comicio/Fiscales/Padrón: borrados en cascada que destruyen historial sin
protección** *(Bug/Diseño · Backend, Base de datos · BE-010, BE-027, DB-006, DB-009,
DB-022)*

El backend registra en auditoría sólo la fila directa que se borra, sin adjuntar lo que
la cascada de la base arrastra con ella (BE-010, BE-027). Las FK de `mesas→comicios`,
`votos_fuerza→mesa`, `votos_lista→mesa` y `fiscal_asignaciones→mesa` son `ON DELETE
CASCADE` (DB-009, DB-022), mientras que el propio esquema demuestra con
`votos_fuerza→fuerza (RESTRICT)` que la intención de diseño sí es proteger los votos
cargados — es una protección aplicada de un solo lado. El mismo patrón, más grave, existe
en `relevamientos→votantes` (DB-006), pudiendo borrar trabajo de campo real sin dejar
rastro. Cambiar el `CASCADE` a `RESTRICT` en el esquema es la corrección de fondo; hasta
que se haga, el backend necesita al menos capturar y auditar lo que la cascada se llevó.

**⬛ G4 — El dato "circuito" no está sanitizado en ningún punto de su recorrido**
*(Seguridad/Diseño · Frontend, Base de datos · FE-003, FE-004, FE-005, DB-031)*

`circuito` entra por importación CSV y se guarda sin normalizar, sin tabla de referencia
ni FK (DB-031). Ese mismo dato sin sanitizar se interpola sin `escaparHtml` en tres
puntos del frontend: el select de filtros del padrón, el modal de alta de votante, y la
tabla de resultados por circuito (FE-003, FE-004, FE-005) — tres rutas de XSS
independientes con el mismo origen. Escapar el dato en las tres pantallas es la
corrección inmediata y suficiente; normalizar `circuito` en el esquema no es urgente para
la seguridad pero reduce la superficie de origen si se hace.

**⬛ G5 — Integridad del DNI en el padrón: validación y constraints inconsistentes en cada
capa** *(Bug/Inconsistencia · Frontend, Backend, Base de datos · FE-007, FE-026, BE-022,
DB-013, DB-005)*

En el frontend, el DNI se interpola crudo dentro de selectores CSS (`querySelector`),
rompiendo la UI si contiene comillas (FE-007), y la validación visual de "mínimo 7
dígitos" no coincide con la validación real de submit (FE-026). En el backend, ningún
endpoint valida formato/longitud de DNI (BE-022) — el error llega crudo desde Postgres en
vez de un 400 controlado. En el esquema, no hay `CHECK` de rango para `anio_nac`/`edad`
(DB-013), y `edad` es un valor estático que se desactualiza con cada re-importación sin
recalcularse (DB-005). Ninguna de las cuatro capas valida lo mismo de la misma forma;
definir una única regla de formato de DNI de punta a punta cierra a la vez el bug de UI,
el 500 no controlado y el riesgo de dato corrupto.

| ID | Título | Categoría | Capas afectadas |
|---|---|---|---|
| ⬛ FE-006 | `resultados.js` interpola `error.message` sin escapar | Seguridad | Frontend |
| ⬛ FE-008 | `actualizarTabla()` del padrón sin protección de carrera | Bug | Frontend |
| ⬛ FE-010 | Crash de Comicio con permiso `fiscalesEdit` sin `fiscalesView` | Bug | Frontend |
| ⬛ FE-011 | Gráfico "Sin datos" queda roto permanentemente | Bug | Frontend |
| ⬛ FE-013 | CSS colisionante entre `padron-styles` y `resultados-styles` | Bug/Inconsistencia | Frontend |
| ⬛ FE-014 | `ApiService.request()` devuelve `undefined` en 401 | Bug | Frontend |
| ⬛ FE-015 | N+1 de asignaciones de fiscales tras cada guardado | Performance | Frontend |
| ⬛ BE-003 | `TRUST_PROXY` como string sin convertir a número | Bug/Seguridad | Backend |
| ⬛ BE-004 | Rate limit global insuficiente contra fuerza bruta | Seguridad | Backend |
| ⬛ BE-005 | `POST /votantes` sobrescribe en silencio a un votante existente | Bug | Backend |
| ⬛ BE-006 | Sin rate limiting específico ni lockout en `/login` | Seguridad | Backend |
| ⬛ BE-007 | Enumeración de usuarios por canal de tiempo | Seguridad | Backend |
| ⬛ BE-008 | Exportador de padrón sin manejo de errores de conexión a mitad de stream | Bug | Backend |
| ⬛ BE-011 | `PUT /listas/:id` no atómico entre metadata y candidatos | Bug | Backend |
| ⬛ DB-004 | `TIMESTAMP` sin timezone inconsistente en módulos viejos vs. nuevos | Diseño/Tipos | Backend, Base de datos |
| ⬛ DB-010 | Posible uso de rol superusuario de Supabase para la conexión de la app | Seguridad | Backend, Base de datos |


## Hallazgos de severidad media de la revisión de código (FE/BE/DB)

**⬛ G7 — Cantidad de votos sin protección contra valores negativos** *(Diseño/Inconsistencia
· Backend, Base de datos · BE-050, DB-025)*

`votos_blancos`/`votos_nulos` no tienen `CHECK (>= 0)` a nivel de esquema (DB-025),
mientras que `votos_fuerza.cantidad` en la misma migración sí lo tiene. El backend
depende hoy únicamente de la validación en `service.js` (BE-050). Agregar el `CHECK` en
el esquema resuelve el problema de raíz sin depender de que ningún camino de escritura
futuro pase por el service.

**⬛ G8 — Política de contraseñas débil, validada sólo en frontend salvo el mínimo de
longitud** *(Seguridad · Frontend, Backend · FE-021, BE-018, BE-019)*

El frontend valida username/password/rol antes de enviar el alta de usuario, pero eso es
trivial de saltear con una request directa (FE-021). Confirmado desde el backend: sí hay
una validación server-side de longitud mínima, pero es baja (6 caracteres) y sin techo de
longitud máxima (BE-018, BE-019), lo que además abre una superficie de agotamiento de CPU
vía `bcrypt` en un servidor chico. Subir el mínimo y agregar un máximo es un cambio
coordinado — el propio código backend advierte que 6 es así para no romper el frontend
actual.

| ID | Título | Categoría | Capas afectadas |
|---|---|---|---|
| ⬛ FE-016 | Listener global de menú exportar acumulable | Mantenibilidad | Frontend |
| ⬛ FE-017 | Lost update al tildar varias fuerzas rápido | Bug | Frontend |
| ⬛ FE-018 | Escape lanza excepción sin `fiscalesView` | Bug | Frontend |
| ⬛ FE-019 | Comparador de barras con `\|\| 1` | Bug | Frontend |
| ⬛ FE-020 | `microchart.js`: `role="img"` sin `aria-label` | Accesibilidad | Frontend |
| ⬛ FE-022 | Errores de login sin `aria-live` | UX/Accesibilidad | Frontend |
| ⬛ FE-023 | Sombra índigo hardcodeada (resabio de marca vieja) | Inconsistencia | Frontend |
| ⬛ FE-024 | Biblioteca de componentes CSS duplicada en Comicio | Mantenibilidad | Frontend |
| ⬛ FE-025 | `mostrarCargando()` del padrón es un stub | UX/Mantenibilidad | Frontend |
| ⬛ FE-027 | Timeout de `ApiService` nunca se aplica | Bug | Frontend |
| FE-028 | `ComicioComponent` mezcla 7 responsabilidades | Mantenibilidad | Frontend |
| FE-029 | Listeners recreados por fila en vez de delegación (Comicio) | Inconsistencia/Performance | Frontend |
| ⬛ BE-012 | `jwt.verify` sin restringir `algorithms` | Seguridad | Backend |
| ⬛ BE-013 | Stack traces descartados en logs internos de producción | Mantenibilidad | Backend |
| ⬛ BE-014 | Sin advisory lock en el runner de migraciones | Bug/Mantenibilidad | Backend |
| ⬛ BE-015 | Permisos `admin.users`/`admin.roles` nunca verificados | Inconsistencia/Seguridad | Backend |
| ⬛ BE-017 | `PUT /users/:id` no valida tipo de `activo` | Bug/Inconsistencia | Backend |
| ⬛ BE-020 | CSV Injection / Formula Injection en exportación | Seguridad | Backend |
| ⬛ BE-021 | Teléfono relevado visible con sólo `padron.view` | Seguridad | Backend |
| ⬛ BE-023 | Campo demasiado largo aborta importación de padrón completa | Bug | Backend |
| ⬛ BE-024 | Permisos `padron.export`/`resultados.export` no aplicados | Mantenibilidad | Backend |
| ⬛ BE-025 | Sin manejo de encoding en importación de CSV | Bug | Backend |
| ⬛ BE-028 | Falta validar `fuerzaId` duplicado al cargar votos | Bug | Backend |
| ⬛ BE-029 | Posible falta de índice compuesto sobre `padron.votantes` | Performance | Backend |
| ⬛ BE-030 | Falta cobertura de test para `TOPE_NOTAS` (Listas) | Mantenibilidad | Backend |
| ⬛ BE-031 | Sin tests de ruta para PUT/DELETE de listas | Mantenibilidad | Backend |
| ⬛ BE-032 | Credencial `admin123` hardcodeada en `api-snapshot.js` | Seguridad | Backend |
| ⬛ DB-011 | Falta índice compuesto `(apellido, nombre, dni)` en `padron.votantes` | Performance | Base de datos |
| ⬛ DB-012 | Índice redundante `idx_votantes_apellido` | Performance | Base de datos |
| DB-014 | `actualizado_por` sin FK, decisión no documentada en esquema | Diseño | Backend, Base de datos |
| ⬛ DB-015 | `email` sin `UNIQUE` en `usuarios` | Diseño | Base de datos |
| DB-017 | Falta índices compuestos para filtros combinados de auditoría | Performance | Base de datos |
| ⬛ DB-018 | `usuarios.rol_id` nullable sin `NOT NULL` | Diseño | Base de datos |
| ⬛ DB-020 | `color` de fuerza sin `CHECK` a nivel de esquema | Diseño | Base de datos |
| ⬛ DB-021 | Índices redundantes con PK compuesta en tablas de comicio | Performance/Mantenibilidad | Base de datos |
| 🟢 DB-023 | Sin `created_at`/`updated_at` en tablas núcleo electoral | Mantenibilidad/Diseño | Base de datos |
| ⬛ DB-024 | Enums de dominio sin CHECK en schema `elecciones` | Diseño | Base de datos |
| DB-026 | Scripts SQL viejos con credenciales fijas en worktree no releaseado | Seguridad | Base de datos |


## Hallazgos de severidad baja e informativa de la revisión de código (FE/BE/DB)

| ID | Título | Categoría | Capas afectadas |
|---|---|---|---|
| ⬛ FE-030 | Clases `.stat-*` duplicadas ya colisionaron (ref. G4-adyacente) | Mantenibilidad | Frontend |
| ⬛ FE-031 | `cambiarOpcionPolitica` sin `await` en su rollback | Mantenibilidad | Frontend |
| ⬛ FE-032 | Fallback N+1 de `enriquecerConDetalles` sin monitoreo | Mantenibilidad/Performance | Frontend |
| FE-033 | Listeners de `document` acumulables si se reinicializa el padrón | Mantenibilidad | Frontend |
| ⬛ FE-034 | `<label>` sin `for` en selector de registros por página | UX/Accesibilidad | Frontend |
| FE-035 | `formatearTipo`/`mostrarToast` duplicados entre componentes | Mantenibilidad | Frontend |
| ⬛ FE-036 | Sin tope de candidatos/suplentes en el cliente (Listas) | Inconsistencia | Frontend |
| ⬛ FE-037 | Pérdida de foco al mover/quitar candidatos (Listas) | UX | Frontend |
| ⬛ FE-038 (obsoleto: `mesaEnEdicionVotos` ya se lee, es el guard de G1) | Código muerto `mesaEnEdicionVotos` | Mantenibilidad | Frontend |
| ⬛ FE-039 | `colorFuerzaVar` sin cast defensivo | Seguridad | Frontend |
| ⬛ FE-040 (obsoleto: sin `comicioView` los modales no existen) | Escape no cierra modal de fiscal sin `comicioView` | UX | Frontend |
| ⬛ FE-041 | Falta `\|\| 0` en cálculo de "Sin Relevar" (NaN%) | Bug | Frontend |
| ⬛ FE-042 | `mostrarTablaSexo` asume orden de array | Bug/Inconsistencia | Frontend |
| ⬛ FE-043 | Gráficos de barra sin estado "Sin datos" | UX/Inconsistencia | Frontend |
| ⬛ FE-044 | Mensaje de error desactualizado ("Chart.js") | Mantenibilidad | Frontend |
| ⬛ FE-045 | Endpoint hardcodeado sin método dedicado en Resultados | Mantenibilidad | Frontend |
| ⬛ FE-046 | Redirección duplicada en flujo de 401 | Mantenibilidad | Frontend |
| ⬛ FE-047 | Botones de icono sin texto accesible (Usuarios) | UX/Accesibilidad | Frontend |
| ⬛ FE-048 | Modales de Usuarios sin `role="dialog"`/focus trap | UX/Accesibilidad | Frontend |
| 🟢 FE-049 | Código duplicado en export/selects (ApiService/Usuarios) | Mantenibilidad | Frontend |
| ⬛ FE-050 | `NavbarComponent` setea username dos veces | Mantenibilidad | Frontend |
| ⬛ FE-051 | Contraseña no se limpia tras login fallido | UX | Frontend |
| ⬛ FE-052 | `MODULES_CONFIG` es código muerto (dashboard.js) | Mantenibilidad | Frontend |
| ⬛ FE-053 | Llamadas API en serie en el dashboard | Performance | Frontend |
| ⬛ FE-054 | Documentación desactualizada sobre páginas de debug | Inconsistencia (doc) | Frontend |
| ⬛ FE-055 | Contenido dinámico sin `aria-live` en todas las páginas | UX/Accesibilidad | Frontend |
| FE-056 | Boilerplate de auth/init duplicado entre páginas | Mantenibilidad | Frontend |
| ⬛ BE-033 | Orden de migraciones depende de disciplina de nombres | Mantenibilidad | Backend |
| ⬛ BE-034 | Orígenes CORS de localhost hardcodeados en producción | Mantenibilidad | Backend |
| ⬛ BE-035 | `crossOriginEmbedderPolicy: false` sin justificación | Mantenibilidad | Backend |
| ⬛ BE-036 | Límite de body 10MB antes de auth/rate limit específico | Performance/Seguridad | Backend |
| ⬛ BE-037 | Sin `server.requestTimeout` explícito | Performance/Seguridad | Backend |
| ⬛ BE-038 | `auditoria/estadisticas` sin límite en `porUsuario`/`porTipo` | Performance | Backend |
| ⬛ BE-039 | Inconsistencia de forma de respuesta en listado de auditoría | Inconsistencia | Backend |
| ⬛ BE-040 | Sin normalización de `username` | Mantenibilidad | Backend |
| ⬛ BE-041 | Código muerto y columnas de export duplicadas | Mantenibilidad | Backend |
| BE-042 | `guardarDetalle` hace 5 round-trips por escritura | Performance | Backend |
| ⬛ BE-043 | Opciones políticas duplicadas entre JS y `CHECK` SQL | Mantenibilidad | Backend |
| ⬛ BE-044 | Rango inicio/fin sin sentido con 0 filas | Inconsistencia | Backend |
| BE-045 | `fileFilter` de multer confía en mimetype/extensión del cliente | Seguridad | Backend |
| ⬛ BE-046 | Sin validación de rango para `anioNac` | Bug | Backend |
| ⬛ BE-047 | Documentación desactualizada sobre backend de comicio/fiscales | Mantenibilidad | Backend |
| ⬛ BE-048 | Coerción silenciosa de `color` de fuerza inválido a 1 | Bug | Backend |
| ⬛ BE-049 | Paginación de fiscales sin desempate estable | Bug/Performance | Backend |
| ⬛ BE-051 | Notas vacías se persisten como `NULL` en candidatos | Bug | Backend |
| BE-052 | Sin validar relación `cantidadLugares` vs. candidatos | Inconsistencia | Backend |
| BE-053 | Sin ownership/scoping de borradores de listas | Inconsistencia | Backend |
| BE-054 | Credenciales por defecto versionadas en `docker-compose.yml` | Seguridad | Backend |
| DB-027 | Índice `idx_relevamientos_fecha` sin uso visible | Performance/Mantenibilidad | Base de datos |
| DB-028 | Índice sobre `sexo`, columna de baja cardinalidad | Performance | Base de datos |
| DB-029 | Inconsistencia de DEFAULT entre `observacion`/`observaciones_detalle` | Mantenibilidad | Base de datos |
| DB-030 | Ausencia total de `COMMENT ON` en el esquema | Mantenibilidad | Base de datos |
| DB-032 | Tablas puente sin PK surrogate vs. patrón con surrogate en auth | Mantenibilidad | Base de datos |
| ⬛ DB-034 | `active_sessions.last_activity` sin índice | Performance | Base de datos |
| ⬛ DB-035 | Falta índice de soporte para lado no-líder de FKs RESTRICT | Performance | Base de datos |
| DB-036 | Sin UNIQUE que impida fuerzas duplicadas por nombre en un comicio | Diseño | Base de datos |
| 🟢 DB-037 | `mesas.numero` sin CHECK > 0, `fiscales.dni` sin UNIQUE | Diseño | Base de datos |
| DB-038 | Ventana horaria de fiscalización hardcodeada como CHECK | Mantenibilidad | Base de datos |
| ⬛ DB-039 | `cantidad_lugares`/`orden` sin cota inferior en Listas | Diseño | Base de datos |
| DB-040 | Tablas obsoletas `comicio_listas`/`votos_lista` no eliminadas | Mantenibilidad | Base de datos |
| DB-041 | Nomenclatura inconsistente para columnas de referencia a usuario | Mantenibilidad | Base de datos |
| DB-042 | Dos convenciones de timestamp dentro del módulo padron | Mantenibilidad | Base de datos |
| DB-043 | Sin Row Level Security habilitado en ninguna tabla *(informativo)* | Seguridad | Backend, Base de datos |


## Reverificación 2026-12-31

Lectura y búsqueda en el código de la rama; no se probó en pantalla ni contra producción.

**Siguen abiertos (25)**

| Área | IDs |
|---|---|
| Pantallas | FE-002 (token en `localStorage`), FE-028, FE-029, FE-033, FE-035, FE-056 |
| Servidor | BE-042, BE-045, BE-052, BE-053, BE-054 |
| Base de datos | DB-007, DB-014, DB-017, DB-027, DB-028, DB-029, DB-030, DB-032, DB-036, DB-038, DB-040, DB-041, DB-042, DB-043 |

**En parte**

| ID | Qué falta |
|---|---|
| BE-027 (G2) | Borrar un fiscal arrastra sus asignaciones y la auditoría guarda solo al fiscal (P14) |
| DB-023 | Solo mesas y asignaciones tienen `updated_at` |
| DB-037 | `mesas.numero` tiene su `CHECK`; `fiscales.dni` no es único |
| FE-049 | La descarga quedó unificada; los dos `<select>` de roles siguen duplicados |

**Corregidos después de la reverificación (2026-12-31, sin desplegar):** FE-015 (los fiscales de cada
mesa se piden solo con la pestaña Fiscales a la vista; al abrirla sigue siendo un pedido por mesa),
FE-037 (Listas conserva el foco) y BE-036 (el cuerpo general bajó de 10 MB a 1 MB; se sigue leyendo
antes de autenticar).

**No se pueden comprobar desde el repositorio:** DB-001 (copia de seguridad en una máquina), DB-010
(rol de la base en producción), DB-026 (worktree local), y si G6 está aplicada en producción.

**Cerrados por decisión, sin cambio de código:** DB-015 (email sin `UNIQUE`) y DB-033.

## Resumen numérico de la revisión de código

| Severidad | Grupos multi-capa | Hallazgos de una sola capa | Total filas | Prioridad asignada |
|---|---|---|---|---|
| Crítica | 3 (G1, G3, G6) | 1 | 4 | P0 |
| Alta | 3 (G2, G4, G5) | 16 | 19 | P1 |
| Media | 2 (G7, G8) | 38 | 40 | P2 |
| Baja | 0 | 62 | 62 | P3 |
| Informativo | 0 | 1 | 1 | P3 |
| **Total** | **8** | **118** | **126** | |

Los 8 grupos multi-capa concentran 35 de los 153 hallazgos originales (23%). El resto
(118) son específicos de una sola capa y se listan tal cual en su backlog de origen
(`BACKLOG-FRONTEND.md`, `BACKLOG-BACKEND.md`, `BACKLOG-DB.md`).
