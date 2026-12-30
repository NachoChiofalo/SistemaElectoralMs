# Cobertura de la matriz

Fase 2 del [plan de testing](../gestion/plan-testing.md). Escenarios en [matriz](matriz.md).

- El relevamiento de la fase 2 se hizo **por lectura**. Los tests de `test/qa/` (fase 3, P-A) sí se
  ejecutaron, el 2026-12-30; también los de `test/e2e/` (fase 4, citados como `e2e/`). "Cubierto" significa que un test comprueba el esperado, no que pase.
- `C` cubierto, `P` parcial, `S` sin test. Los archivos están en `test/`.
- Los `e2e/*.e2e.js` requieren `DATABASE_URL_TEST` y un Chromium, y no entran en `npm test`.
- **[BD]** solo corre con `DATABASE_URL_TEST`. Todo `migraciones.test.js` es un único test que se
  saltea sin esa variable; sus subtests comparten la base y dependen del orden. Los [BD] de `qa/` crean
  y borran su propia base en ese servidor, y solo aceptan localhost.
- Los guiones `scripts/verificar-*.js` son manuales y no se contaron.

## Acceso y auditoría

| ID | P | Est. | Test | Falta o nota |
|---|---|---|---|---|
| ACC-01 | A | C | `integracion.test.js:101-127`; `qa/rutas-sin-token.test.js:87-116` | Todas las rutas; falla si aparece una sin listar |
| ACC-02 | A | C | `core.test.js:92-102`, `:154-170`; `auth.test.js:397-402` | |
| ACC-03 | A | P | `integracion.test.js:89-99`, `:129-140`; `core.test.js:122-133`; `qa/rutas-sin-token.test.js:118-130` | Logout sin cabecera responde 401 y `06-api-y-datos` lo lista como público: pregunta abierta |
| ACC-04 | A | C | `permisos.test.js:86-137`, `:139-162`; `padron.test.js:813-833` | |
| ACC-05 | A | C | `qa/permisos-por-ruta.test.js:54-59` | |
| ACC-06 | A | C | `permisos.test.js:248-268` | |
| ACC-07 | A | C | `qa/permisos-por-ruta.test.js:66-86` | |
| ACC-08 | A | C | `comicio.test.js:448-472`, `:502-511`; `qa/permisos-por-ruta.test.js:88-98` | |
| ACC-09 | A | C | `fiscales.test.js:255-279`; `qa/permisos-por-ruta.test.js:100-109` | |
| ACC-10 | A | C | `listas.test.js:231-257`, `:333-352` | |
| ACC-11 | A | C | `migraciones.test.js:66-87`, `:553-561` [BD]; `qa/sesion-y-usuarios.test.js:49-61` [BD] | |
| ACC-12 | A | C | `e2e/permisos.e2e.js` | Fallo conocido QA-010 (menú) |
| ACC-13 | A | C | `permisos.test.js:164-186` | |
| ACC-14 | A | C | `migraciones.test.js:553-561` [BD]; `qa/relevamientos.test.js:214-230` [BD]; `e2e/permisos.e2e.js` | |
| ACC-15 | A | C | `auth.test.js:141-157`; `migraciones.test.js:535-544` [BD] | Mayúsculas solo con BD |
| ACC-16 | A | C | `auth.test.js:159-170`; `login-seguridad.test.js:47-62`; `qa/sesion-y-usuarios.test.js:165-176` [BD] | Fallo conocido QA-003 |
| ACC-17 | A | C | `auth.test.js:172-181` | |
| ACC-18 | A | C | `login-seguridad.test.js:23-45`; `qa/login-limite.test.js:17-38` | La ventana se comprueba por el encabezado, sin esperar 15 min |
| ACC-19 | A | C | `qa/sesion-y-usuarios.test.js:63-69` [BD]; `e2e/sesion.e2e.js` | Fallo conocido QA-009 (la sesión vieja cierra la nueva) |
| ACC-20 | A | C | `auth.test.js:217-225`; `migraciones.test.js:649-682` [BD] | |
| ACC-21 | A | C | `qa/sesion-y-usuarios.test.js:71-96` [BD] | Con el valor por defecto; no otro configurado |
| ACC-22 | A | C | `auth.test.js:274-290`; `qa/sesion-y-usuarios.test.js:98-108` [BD] | |
| ACC-23 | A | C | `auth.test.js:274-290`; `jwt.test.js:38-51` | |
| ACC-24 | A | C | `auth.test.js:257-272`; `jwt.test.js:28-36` | |
| ACC-25 | A | C | `auth.test.js:195-215` | |
| ACC-26 | A | C | `auth.test.js:240-248`; `migraciones.test.js:673-678` [BD] | |
| ACC-27 | B | C | `auth.test.js:325-336`, `:372-380` | |
| ACC-28 | B | C | `qa/sesion-y-usuarios.test.js:145-163` [BD] | Fallo conocido QA-004 (edición) |
| ACC-29 | A | P | `qa/sesion-y-usuarios.test.js:110-143` [BD] | Estado y rol; fallo conocido QA-001. Clave sin probar (Q4) |
| ACC-30 | C | P | `auth.test.js:338-346` | Nombre y correo |
| ACC-31 | B | C | `migraciones.test.js:535-551` [BD]; `auth.test.js:301-311` (nombre igual) | La variante de mayúsculas solo con BD |
| ACC-32 | B | C | `auth.test.js:183-193`, `:227-238` | |
| ACC-33 | B | S | — | `auth.test.js:271` solo el caso negativo |
| ACC-34 | B | P | `auth.test.js:360-370` | Editar, activar, resetear |
| ACC-35 | B | P | `auditoria.test.js:57-102` | Cuándo y valores |
| ACC-36 | B | C | `migraciones.test.js:165-185` [BD] | |
| ACC-37 | B | C | `auditoria.test.js:46-55` | |
| ACC-38 | B | S | — | |
| ACC-39 | B | C | `csp.test.js:34-52` | |
| ACC-40 | B | C | `login-seguridad.test.js:80-93` | |
| ACC-41 | A | C | `e2e/sesion.e2e.js` | Por inactividad y por segundo login |

## Padrón, relevamiento y opciones

| ID | P | Est. | Test | Falta o nota |
|---|---|---|---|---|
| PAD-01 | B | C | `padron.test.js:69-97`; `migraciones.test.js:233-262` [BD] | Acentos solo con BD |
| PAD-02 | B | C | `padron.test.js:99-111`, `:780-795`; `migraciones.test.js:251-253` [BD] | |
| PAD-03 | B | S | — | |
| PAD-04 | B | S | — | |
| PAD-05 | B | C | `padron.test.js:39-61`; `migraciones.test.js:509-533` [BD] | El de BD admite que las dos terminen |
| PAD-06 | B | S | — | |
| PAD-07 | B | P | `padron.test.js:715-733`, `:772-776` | Nombre y apellido faltantes |
| PAD-08 | B | C | `padron.test.js:735-742`; `migraciones.test.js:215-231` [BD]; `e2e/padron.e2e.js` | |
| PAD-09 | C | P | `padron.test.js:698-711` | El 50 por defecto |
| PAD-10 | C | S | — | |
| PAD-11 | C | P | `padron.test.js:854-872` | Mira el SQL y los parámetros, no el resultado |
| PAD-12 | C | S | — | |
| PAD-13 | B | S | — | |
| PAD-14 | A | C | `padron.test.js:318-358`; `qa/relevamientos.test.js:58-74` [BD]; `e2e/padron.e2e.js` | En pantalla falla: QA-006 |
| PAD-15 | A | C | `padron.test.js:331-341`; `qa/relevamientos.test.js:76-84` [BD] | |
| PAD-16 | A | C | `padron.test.js:605-618`; `qa/relevamientos.test.js:86-95` [BD] | |
| PAD-17 | A | C | `padron.test.js:539-569`; `qa/relevamientos.test.js:97-111` [BD] | |
| PAD-18 | A | C | `padron.test.js:527-537`; `qa/relevamientos.test.js:113-122` [BD] | |
| PAD-19 | A | C | `padron.test.js:631-642`; `qa/relevamientos.test.js:124-129` [BD] | |
| PAD-20 | A | C | `padron.test.js:571-590`; `qa/relevamientos.test.js:172-178` [BD] | |
| PAD-21 | A | C | `padron.test.js:592-603`; `qa/relevamientos.test.js:180-188` [BD] | |
| PAD-22 | A | C | `e2e/padron.e2e.js` | Fallo conocido QA-006 |
| PAD-23 | A | C | `padron.test.js:837-850`; `frontend-regresiones.test.js:206-222`; `e2e/padron.e2e.js` | |
| PAD-24 | A | C | `fichas.test.js:16-51`; `frontend-regresiones.test.js:206-214`; `e2e/padron.e2e.js`; `e2e/red.e2e.js` | |
| PAD-25 | A | C | `frontend-regresiones.test.js:224-227`; `e2e/red.e2e.js` | Con el límite del cliente reducido a 1 s |
| PAD-26 | A | C | `e2e/red.e2e.js` | Fallos conocidos QA-007 y QA-008 |
| PAD-27 | C | C | `e2e/padron.e2e.js` | |
| PAD-28 | B | P | `padron.test.js:455-483`; `e2e/padron.e2e.js` | Se invoca la consulta sin esperar los 30 s; segundo plano sin probar |
| PAD-29 | B | P | `padron.test.js:438-453` | Solo el dato, no el panel |
| PAD-30 | B | C | `padron.test.js:175-210`; `e2e/padron.e2e.js` | Dos de las cuatro casillas |
| PAD-31 | A | C | `qa/relevamientos.test.js:190-212` [BD] | |
| PAD-32 | A | C | `e2e/padron.e2e.js` | |
| PAD-33 | B | P | `frontend-regresiones.test.js:17-30`; `migraciones.test.js:343-348` [BD] | Tres archivos del frontend; nada del backend |
| PAD-34 | A | C | `permisos.test.js:209-244` | |
| PAD-35 | A | C | `permisos.test.js:188-207` | |
| PAD-36 | B | C | `migraciones.test.js:422-426` [BD] | |
| PAD-37 | B | C | `migraciones.test.js:431-446` [BD] | |
| PAD-38 | B | C | `migraciones.test.js:427`, `:430` [BD] | |
| PAD-39 | B | S | — | |
| PAD-40 | B | S | — | |
| PAD-41 | B | C | `migraciones.test.js:358-412` [BD] | |
| PAD-42 | B | P | `padron.test.js:145-171`; `migraciones.test.js:463-486` [BD] | "Solo relevados" |
| PAD-43 | B | S | — | |
| PAD-44 | B | P | `escapado.test.js:39-109` | Lista fija de interpolaciones |
| PAD-45 | B | S | — | |
| PAD-46 | B | P | `padron.test.js:388-398` | Quién y valores |
| PAD-47 | C | C | `padron.test.js:684-696`; `qa/relevamientos.test.js:232-243` [BD] | Fallo conocido QA-002 |

## Resultados

| ID | P | Est. | Test | Falta o nota |
|---|---|---|---|---|
| RES-01 | B | P | `padron.test.js:228-246`; `migraciones.test.js:318-327` [BD] | Porcentajes globales contra BD |
| RES-02 | B | S | — | `migraciones.test.js:393` solo mira claves |
| RES-03 | B | P | `migraciones.test.js:579-601` [BD] | Bordes de cada rango |
| RES-04 | B | S | — | |
| RES-05 | B | S | — | `migraciones.test.js:397-400` solo mira claves |
| RES-06 | B | C | `padron.test.js:799-811`; `migraciones.test.js:306-335` [BD] | |
| RES-07 | B | P | `padron.test.js:248-265`; `migraciones.test.js:488-507` [BD] | Condiciones, alta e importación |
| RES-08 | B | P | `padron.test.js:228-241` | El vencimiento del caché |
| RES-09 | A | C | `permisos.test.js:98-102`; `padron.test.js:813-833` | |
| RES-10 | B | C | `e2e/importar.e2e.js` | |
| RES-11 | B | S | — | |
| RES-12 | B | S | — | |
| RES-13 | B | P | `e2e/importar.e2e.js` | Listar y buscar; falta exportar |
| RES-14 | B | S | — | |
| RES-15 | B | C | `e2e/importar.e2e.js` | Los contadores de ubicación del mapa no se afirman (Q1) |

## Comicio, fiscales y listas

| ID | P | Est. | Test | Falta o nota |
|---|---|---|---|---|
| ELE-01 | B | P | `comicio.test.js:198-217` | Nombre vacío |
| ELE-02 | B | C | `comicio.test.js:409-420`, `:530-534` | |
| ELE-03 | B | S | — | |
| ELE-04 | B | C | `e2e/comicio.e2e.js` | |
| ELE-05 | B | C | `comicio.test.js:219-246` | |
| ELE-06 | B | P | `comicio.test.js:258-266` | Desempate por nombre y DNI |
| ELE-07 | B | C | `comicio.test.js:268-289`; `e2e/comicio.e2e.js` | El SQL de solapamiento se prueba en e2e (borde y contigua) |
| ELE-08 | B | S | — | |
| ELE-09 | B | S | — | |
| ELE-10 | B | C | `comicio.test.js:358-371`; `migraciones.test.js:603-622` [BD]; `e2e/comicio.e2e.js` | Texto de confirmación: QA-011 |
| ELE-11 | B | C | `comicio.test.js:373-386`; `migraciones.test.js:627-638` [BD] | |
| ELE-12 | B | P | `comicio.test.js:365`, `:385` | Borrar comicio |
| ELE-13 | B | P | `comicio.test.js:311-320` | Solo blancos negativos |
| ELE-14 | B | C | `comicio.test.js:300-309` | |
| ELE-15 | B | P | `comicio.test.js:337-350` | El reemplazo lo hace el repositorio falso |
| ELE-16 | B | P | `e2e/comicio.e2e.js` | Falta el detalle por fuerza y varias mesas con votos |
| ELE-17 | B | C | `fiscales.test.js:112-123` | |
| ELE-18 | B | S | — | |
| ELE-19 | B | P | `fiscales.test.js:152-164` | Bordes exactos; no se prueba terminar a las 18:00 |
| ELE-20 | B | C | `fiscales.test.js:166-174` | |
| ELE-21 | B | C | `fiscales.test.js:176-186`; `migraciones.test.js:123-153` [BD] | |
| ELE-22 | B | C | `fiscales.test.js:188-197`; `migraciones.test.js:155-162` [BD] | |
| ELE-23 | B | C | `fiscales.test.js:199-211` | |
| ELE-24 | B | S | — | |
| ELE-25 | B | P | `fiscales.test.js:213-224`, `:298-307` | La consulta real no se prueba |
| ELE-26 | B | S | — | |
| ELE-27 | C | P | `listas.test.js:89-110` | Nombre vacío |
| ELE-28 | C | C | `listas.test.js:112-145` | El borde de 60 no se prueba |
| ELE-29 | C | C | `listas.test.js:305-311` | |
| ELE-30 | C | P | `listas.test.js:159-176` | Huecos en suplentes |
| ELE-31 | B | P | `comicio.test.js:388-397`; `fiscales.test.js:226-233`; `listas.test.js:78-87` | Ediciones y bajas |
| ELE-32 | B | C | `e2e/comicio.e2e.js` | |

## Mapa

| ID | P | Est. | Test | Falta o nota |
|---|---|---|---|---|
| MAP-01 | A | C | `qa/rutas-sin-token.test.js:102-116` | |
| MAP-02 | A | C | `territorio.test.js:286-293` | |
| MAP-03 | A | C | `migraciones.test.js:81-87` [BD] | |
| MAP-04 | A | C | `territorio.test.js:294-299` | |
| MAP-05 | C | C | `e2e/permisos.e2e.js` | |
| MAP-06 | A | C | `territorio.test.js:269-284`; `migraciones.test.js:854-855` [BD] | |
| MAP-07 | A | C | `territorio.test.js:138-147`; `e2e/mapa.e2e.js` | |
| MAP-08 | A | C | `territorio.test.js:313-336`; `e2e/mapa.e2e.js` | |
| MAP-09 | A | C | `e2e/mapa.e2e.js` | |
| MAP-10 | A | C | `territorio.test.js:211-218`; `migraciones.test.js:877-880` [BD]; `e2e/mapa.e2e.js` | |
| MAP-11 | B | C | `geocodificacion.test.js:245-261`; `migraciones.test.js:89-116`, `:790-792` [BD] | |
| MAP-12 | B | C | `geocodificacion.test.js:213-226` | |
| MAP-13 | B | C | `migraciones.test.js:885-889` [BD] | |
| MAP-14 | B | C | `territorio.test.js:205-208`; `migraciones.test.js:864-866` [BD] | |
| MAP-15 | B | C | `migraciones.test.js:778-803`, `:823-833` [BD] | |
| MAP-16 | B | C | `migraciones.test.js:819-821` [BD] | |
| MAP-17 | C | C | `territorio.test.js:149-157` | |
| MAP-18 | B | C | `migraciones.test.js:868-870` [BD]; `territorio.test.js:327-330` | |
| MAP-19 | B | C | `territorio.test.js:194-202`; `migraciones.test.js:857-863` [BD] | |
| MAP-20 | B | S | — | |
| MAP-21 | B | P | `territorio.test.js:53-83` | Mira las consultas de capas; no afirma la ausencia de datos |
| MAP-22 | B | S | — | |

## Resumen

Cubierto / parcial / sin test.

| Zona | P-A | P-B | P-C | Total |
|---|---|---|---|---|
| ACC | 26 / 2 / 0 | 8 / 2 / 2 | 0 / 1 / 0 | 34 / 5 / 2 (41) |
| PAD | 17 / 0 / 0 | 9 / 7 / 8 | 2 / 2 / 2 | 28 / 9 / 10 (47) |
| RES | 1 / 0 / 0 | 3 / 5 / 6 | — | 4 / 5 / 6 (15) |
| ELE | — | 13 / 9 / 6 | 2 / 2 / 0 | 15 / 11 / 6 (32) |
| MAP | 9 / 0 / 0 | 8 / 1 / 2 | 2 / 0 / 0 | 19 / 1 / 2 (22) |
| **Total** | **53 / 2 / 0** (55) | **41 / 24 / 24** (89) | **6 / 5 / 2** (13) | **100 / 31 / 26** (157) |

## P-A parciales

| ID | Qué falta |
|---|---|
| ACC-03 | Definir si el logout sin cabecera debe aceptarse |
| ACC-29 | Cambio de clave (Q4) |
