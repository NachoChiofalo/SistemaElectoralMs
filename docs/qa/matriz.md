# Matriz de escenarios

Fase 1 del [plan de testing](../gestion/plan-testing.md). El cruce con los tests está en
[cobertura](cobertura.md).

## Cómo leerla

- **Fuente:** `R-nn` = [reglas](../claude-context/02-reglas.md); `acc`, `pad`, `mu`, `res`, `ele`,
  `map` = archivos de [docs/funcional/](../funcional/README.md) (acceso, padron, multiusuario,
  resultados, eleccion, mapa); `api` = [API y datos](../claude-context/06-api-y-datos.md); `conc`,
  `seg` = `docs/tecnico/` (concurrencia, seguridad); `adr` = `docs/adr/`; `S0nn`, `SG1`, `SG3` =
  `specs/`; `plan` = plan de testing.
- **Impl.** (según lectura del código, nada ejecutado): `Sí`, `Parcial`, `No`, `Dudoso` (a revisar
  por una persona), `Sin ver` (no se revisó).
- **P:** `A`, `B`, `C` del plan. Lo que el plan no nombra se asignó por cercanía (R-16 y R-18 en B).
- **Tipo:** `U` unitaria, `I` integración, `E` E2E, `S` seguridad.

## Acceso y auditoría (ACC)

| ID | Precondición | Acción | Esperado | Fuente | Impl. | P | Tipo |
|---|---|---|---|---|---|---|---|
| ACC-01 | Sin token | Pedir cada ruta de datos de padrón, usuarios, auditoría, listas, comicio y fiscales | 401 en todas | R-03; api Endpoints | Sí | A | I,S |
| ACC-02 | Token mal formado, vencido, de otro secreto o algoritmo | Pedir una ruta protegida | 401 | R-03; seg Autenticación | Sí | A | U,S |
| ACC-03 | Sin token | Pedir login, logout, refresh y `/health` | Alcanzables sin sesión | api Endpoints | Parcial | A | I |
| ACC-04 | Sesión sin el permiso | Pedir rutas de padrón y resultados | 403; con el permiso de `api`, pasa | api Endpoints y Permisos | Sí | A | I,S |
| ACC-05 | Sesión sin `padron.edit` / `padron.view` | `POST importar-csv`; `GET cambios` | 403 | api Endpoints; pad Importar | Sí | A | I,S |
| ACC-06 | Sesión sin `admin.system` | Consultar auditoría | 403 | api Endpoints | Sí | A | I,S |
| ACC-07 | Encargado o consultor | Listar, crear, editar, desactivar usuarios, ver roles, resetear clave | 403 en todas | api Endpoints; acc Usuarios | Sí | A | I,S |
| ACC-08 | Sin `comicio.view` / `comicio.edit` | Cada ruta de comicios, fuerzas, mesas, votos, métricas | 403 | api Endpoints | Sí | A | I,S |
| ACC-09 | Sin `fiscales.view` / `fiscales.edit` | Cada ruta de fiscales, asignaciones, agenda | 403 | api Endpoints | Sí | A | I,S |
| ACC-10 | Sin `listas.view` / `listas.edit` | Listar, crear, editar, borrar | 403 | api Endpoints | Sí | A | I,S |
| ACC-11 | Base migrada | Ver permisos de cada rol | Exactamente los de la tabla; mapa, listas, comicio, fiscales, usuarios, auditoría solo administrador | api Permisos; acc Permisos | Sí | A | I |
| ACC-12 | Encargado y consultor (E2E-04) | Recorrer menú y URL directas | Solo ven lo permitido | plan E2E-04; acc Permisos | Sin ver | A | E |
| ACC-13 | No administrador, aun con permisos de padrón | Exportar padrón o relevamientos | 403 | R-14 | Sí | A | I,S |
| ACC-14 | Administrador; encargado | Exportar; ver botones | El administrador descarga; el encargado no ve botones de exportar | R-14; acc Permisos | Sí | A | I,E |
| ACC-15 | Usuario activo | Login con el usuario en otras mayúsculas | Entra; recibe tokens y permisos | acc Sesión | Sí | A | U,I |
| ACC-16 | Usuario inexistente, clave mala, cuenta inactiva | Login | El error no revela si el usuario existe | acc Sesión | Dudoso | A | U,S |
| ACC-17 | Usuario inactivo | Login con su clave | No entra | acc Sesión | Sí | A | U |
| ACC-18 | Límite por defecto | Fallar login repetidas veces | Se limita a 10 por 15 minutos, por IP y usuario | acc Sesión | Sí | A | I,S |
| ACC-19 | Sesión abierta (E2E-03) | Segundo login; usar el token anterior | La sesión anterior queda cerrada | R-04; acc Sesión | Sí | A | I,S |
| ACC-20 | Sesión abierta | Segundo login; renovar con el refresh anterior | Rechazado | R-04; SG3 criterios | Sí | A | U,I |
| ACC-21 | Sesión sin actividad más de 30 min (configurable) | Pedir una ruta | 401, sesión cerrada | acc Sesión | Sí | A | U,I |
| ACC-22 | Sesión cerrada con logout | Reusar el token | Rechazado | seg Autenticación (revocación) | Sí | A | I,S |
| ACC-23 | Token vencido de firma válida | Logout | Responde bien y cierra la sesión | acc Sesión; SG3 | Sí | A | U |
| ACC-24 | Token de firma inválida | Logout | No cierra ninguna sesión ni se audita | SG3 criterios | Sí | A | U,S |
| ACC-25 | Refresh ya usado o inventado | Renovar | 401 | acc Sesión | Sí | A | U |
| ACC-26 | Login hecho | Mirar lo persistido | El refresh token se guarda como hash | seg Autenticación | Sí | A | U,I |
| ACC-27 | Alta o reseteo | Clave de 7 caracteres o de más de 72 bytes | Rechazada | acc Usuarios | Sí | B | U |
| ACC-28 | Administrador | Desactivarse a sí mismo, por cualquier ruta | Rechazado | acc Usuarios | Parcial | B | I |
| ACC-29 | Usuario con sesión | Cambiarle rol, estado o clave; su siguiente pedido | El cambio rige en ese pedido | acc Usuarios | Dudoso | A | I,S |
| ACC-30 | Sesión | Editar nombre, correo y clave propios | Se guardan | acc Usuarios | Sí | C | I |
| ACC-31 | Existe un usuario | Crear otro que difiere solo en mayúsculas | Rechazado | acc Sesión | Sí | B | U,I |
| ACC-32 | — | Login correcto, fallido y renovación | Quedan auditados | acc Auditoría | Sí | B | U |
| ACC-33 | Sesión | Logout | Queda auditado | acc Auditoría | Sí | B | U |
| ACC-34 | Administrador | Crear, editar, activar, desactivar, resetear | Cada cambio queda auditado | acc Auditoría | Sí | B | U |
| ACC-35 | Operación auditable | Leer el registro | Quién, qué, cuándo, IP y valores | acc Auditoría | Sí | B | U,I |
| ACC-36 | Registro existente | `UPDATE` o `DELETE` directo en la base | La base lo rechaza | R-19; adr 0009 | Sí | B | I,S |
| ACC-37 | Falla la escritura de auditoría | Operar | La operación no falla | acc Auditoría | Sí | B | U |
| ACC-38 | Registros varios | Filtrar por usuario, operación, entidad y fechas; pedir más de 200 | Filtra; devuelve 200 como máximo | acc Auditoría | Sí | B | I |
| ACC-39 | — | Leer el encabezado CSP | `script-src` sin `unsafe-inline` | seg CSP | Sí | B | I,S |
| ACC-40 | — | Enviar a `/api/auth` más de 16 KB | Rechazado | seg Límites | Sí | B | I,S |
| ACC-41 | Sesión vencida con el panel abierto (E2E-09) | Guardar | Vuelve a login sin guardar a ciegas | plan E2E-09 | Sin ver | A | E |

## Padrón, relevamiento y opciones (PAD)

| ID | Precondición | Acción | Esperado | Fuente | Impl. | P | Tipo |
|---|---|---|---|---|---|---|---|
| PAD-01 | CSV con las columnas oficiales, UTF-8 o Windows-1252 | Importar | Carga sin perder acentos | pad Importar | Sí | B | U,I |
| PAD-02 | Filas sin DNI, nombre, apellido, año válido o con campo largo | Importar | Se descartan y se cuentan | pad Importar | Sí | B | U,I |
| PAD-03 | Votante relevado presente en el CSV | Reimportar con datos nuevos | Se actualiza el votante; el relevamiento no cambia | pad Importar | Sí | B | I |
| PAD-04 | Falla a mitad de la importación | Importar | No queda nada a medias | pad Importar | Sí | B | I |
| PAD-05 | Importación en curso | Importar otra | 409 | pad Importar | Sí | B | U,I |
| PAD-06 | Archivo de más de 25 MB | Importar | Rechazado | pad Importar | Sí | B | I,S |
| PAD-07 | — | Alta con DNI de otro largo, o sin nombre, apellido o año | Rechazada | pad Alta manual | Sí | B | U,I |
| PAD-08 | DNI existente | Alta con ese DNI | 409, sin pisar al existente | pad Alta manual | Sí | B | U,I |
| PAD-09 | Padrón grande | Listar sin límite y con límite enorme | 50 por página; 500 como máximo | pad Buscar | Sí | C | U |
| PAD-10 | — | Buscar varias palabras en DNI, nombre, apellido o domicilio | Coinciden todas las palabras | pad Buscar | Sí | C | I |
| PAD-11 | Apellidos con tilde y con Ñ | Filtrar por inicial | Sin distinguir tildes; la Ñ es propia | pad Buscar | Sí | C | U,I |
| PAD-12 | — | Filtrar por circuito, sexo, opción o sin relevar | Solo lo que cumple | pad Buscar | Sí | C | I |
| PAD-13 | Votante sin relevamiento | Abrir la ficha | Muestra la opción neutra | pad Relevar | Sí | B | U |
| PAD-14 | Ficha con opción, teléfono y observación | Escribir un solo campo | Los otros no cambian | R-11; conc capa 1 | Sí | A | I |
| PAD-15 | Ficha con observación | Mandar `""` | Se vacía | R-11; conc capa 1 | Sí | A | I |
| PAD-16 | — | Escribir sin `version` | 400, nada escrito | R-12; conc capa 2 | Sí | A | U,I |
| PAD-17 | Otra persona guardó | Escribir con `version` vieja | 409 con estado y autor del servidor; la fila no cambia | R-12; mu Garantías | Sí | A | I |
| PAD-18 | `version` vigente | Escribir un cambio | Se aplica y sube en 1 | conc capa 2 | Sí | A | I |
| PAD-19 | Otra persona creó la ficha | Escribir con `version` 0 | 409 | conc capa 2 | Sí | A | I |
| PAD-20 | Dos pedidos con la misma versión | Enviarlos a la vez | Uno 200, otro 409 | R-12; conc capa 2 | Sí | A | I |
| PAD-21 | `version` vigente | Guardar el mismo valor | 200; la versión no sube | conc capa 2 | Sí | A | I |
| PAD-22 | Dos usuarios, misma ficha (E2E-02) | Guardar el segundo | El panel no se cierra, lo escrito sigue, se ve lo del servidor y decide la persona; nada se mezcla | R-12; mu conflicto | Sí | A | E |
| PAD-23 | Fila cambiada por otro | Cambiar la opción desde la tabla | Manda la versión del listado; avisa y recarga sin pisar | mu conflicto | Sí | A | U,E |
| PAD-24 | Dos cambios rápidos sobre un DNI | Guardar | Nunca dos en vuelo; el segundo usa la versión del primero | S026 criterios | Sí | A | U |
| PAD-25 | La escritura excede el tiempo | Guardar | Relee la ficha antes de decir que no se guardó | S026 criterios | Sí | A | E |
| PAD-26 | Sin conexión o respuesta 500 (E2E-08) | Guardar | Aviso claro, sin datos perdidos ni 409 propio | plan E2E-08; S026 | Sin ver | A | E |
| PAD-27 | La última edición es de la misma persona | Recibir 409 | Se explica como propio | S026 criterios | Sí | C | E |
| PAD-28 | Otro cambia una fila | Esperar 30 s | Se marca sin redibujar; no marca lo propio ni consulta en segundo plano | mu Garantías | Sí | B | E |
| PAD-29 | Ficha editada por otro | Abrir el panel | Relee y muestra quién editó | mu Garantías | Sí | B | U,E |
| PAD-30 | — | Guardar y limpiar condiciones especiales | Se guardan las cuatro juntas y se pueden limpiar | pad Condiciones | Sí | B | U,I |
| PAD-31 | Ficha con datos y `version` | Guardar condiciones | No cambia versión, opción, teléfono ni observación | mu Qué NO cubre | Sí | A | I |
| PAD-32 | Encargado (E2E-01) | Buscar, marcar opción, cargar teléfono y observación, recargar | Los tres valores quedan | mu Verificarlo; plan E2E-01 | Sí | A | E |
| PAD-33 | Instancia con otros partidos | Revisar esquema y código | No nombran partidos | R-10; adr 0010 | Parcial | B | U |
| PAD-34 | No administrador | Crear, editar, borrar opciones | 403 | R-10; pad Opciones | Sí | A | I,S |
| PAD-35 | Permiso de padrón, resultados o dashboard; u otro | Listar opciones | Los tres primeros ven; el resto 403 | api Endpoints | Sí | A | I |
| PAD-36 | Opción existente | Cambiar su `codigo` | Rechazado | R-10 | Sí | B | I |
| PAD-37 | Opción con relevamientos | Borrarla | Rechazado | R-10 | Sí | B | I |
| PAD-38 | Opción neutra | Borrarla o darle color | Rechazado | R-10 | Sí | B | I |
| PAD-39 | 9 y 10 opciones | Crear otra | Entra la décima; la undécima se rechaza | R-10 | Sí | B | U,I |
| PAD-40 | — | Color fuera de 1–8, código de más de 20, etiqueta de más de 50 | Rechazado | pad Opciones | Sí | B | U |
| PAD-41 | Opciones distintas de las iniciales | Relevar y ver resultados | Funciona con ellas | R-10; adr 0010 | Sí | B | I |
| PAD-42 | Administrador | Exportar padrón completo y solo relevados | CSV con lo pedido, fallecidos incluidos | pad Exportar; R-13 | Sí | B | U,I |
| PAD-43 | Administrador | Exportar | Queda auditado | pad Exportar; acc Auditoría | Sí | B | I |
| PAD-44 | Datos con marcado HTML | Dibujar listado y ficha | Se muestran como texto | seg XSS | Sin ver | B | U,S,E |
| PAD-45 | — | Importar y dar de alta | Quedan auditados | acc Auditoría | Sí | B | I |
| PAD-46 | — | Escribir un relevamiento | Auditado con quién, qué y valores | acc Auditoría | Sí | B | U,I |
| PAD-47 | Padrón cargado, `padron.view` | `GET /api/padron/estado` y `/health` | `success` con el estado del padrón | api Endpoints (forma de respuesta) | Dudoso | C | I |

## Resultados (RES)

| ID | Precondición | Acción | Esperado | Fuente | Impl. | P | Tipo |
|---|---|---|---|---|---|---|---|
| RES-01 | Padrón con relevados | Ver totales | Porcentaje por opción sobre relevados; avance sobre votantes | res | Sí | B | U,I |
| RES-02 | Datos conocidos | Corte por sexo | Valores correctos | res | Sí | B | I |
| RES-03 | Edades 18, 30, 31, 45, 46, 60, 61 | Corte etario | 18–30, 31–45, 46–60, 60+; edad = año actual menos año de nacimiento | res | Sí | B | I |
| RES-04 | Varios circuitos | Corte por circuito | Valores correctos | res | Sí | B | I |
| RES-05 | Condiciones cargadas | Corte por condiciones | Valores correctos | res | Sí | B | I |
| RES-06 | Apellidos repetidos | Ver familias | Mínimo 2 integrantes, hasta 100 filas | res | Sí | B | U,I |
| RES-07 | Resultados en caché | Cambiar relevamiento, condiciones, votante, importación u opciones | Se refrescan | res | Sí | B | U,I |
| RES-08 | Cambio hecho fuera del sistema | Consultar | Demora como máximo 60 s | res | Sí | B | U |
| RES-09 | Sin `resultados.view` | Pedir resultados | 403 | res; api | Sí | A | I,S |
| RES-10 | Fallecido relevado | Ver totales, votos y avance | No cuenta | R-13 | Sí | B | I |
| RES-11 | Fallecido relevado | Cortes por sexo, edad, circuito y apellido | No cuenta | R-13 | Sí | B | I |
| RES-12 | Fallecido con otras condiciones | Estadísticas de condiciones | Solo cuenta en el contador de fallecidos | R-13 | Parcial | B | I |
| RES-13 | Fallecido | Listar, buscar, exportar | Aparece | R-13 | Sí | B | I |
| RES-14 | Fallecido dentro del rango de una mesa | Ver participación del comicio | No cuenta entre los votantes asignados | R-13; ele Métricas | No | B | I |
| RES-15 | CSV sintético (E2E-05) | Importar y ver padrón, resultados y mapa | Totales coherentes; fallecidos fuera | plan E2E-05; R-13 | Sin ver | B | E |

## Comicio, fiscales y listas (ELE)

| ID | Precondición | Acción | Esperado | Fuente | Impl. | P | Tipo |
|---|---|---|---|---|---|---|---|
| ELE-01 | — | Crear comicio sin nombre, con tipo inválido o sin fuerza | 400 | ele Comicios; S015 | Sí | B | U |
| ELE-02 | — | Crear fuerza sin nombre o con color fuera de 1–8 | 400 | ele Comicios | Sí | B | U |
| ELE-03 | Comicio | Mesa con número 0, negativo o decimal | Rechazada | ele Comicios | Sí | B | U |
| ELE-04 | Existe la mesa N | Crear otra N en el comicio | 409 | ele Comicios; S015 | Sí | B | I |
| ELE-05 | Comicio | Rango con dos DNI, ninguno o uno solo | Los dos primeros entran; uno solo, no | ele Comicios | Sí | B | U |
| ELE-06 | Votantes con apellido y nombre iguales | "hasta" anterior a "desde" en orden apellido, nombre, DNI | 400 | ele Comicios; S015 | Sí | B | U,I |
| ELE-07 | Mesa con rango | Crear otra que se cruce, comparta borde o sea contigua | Cruce y borde 409; contigua entra | R-21 | Sí | B | U,I |
| ELE-08 | Dos mesas | Editar una para que se cruce; guardarla sin cambios | El cruce 409; consigo misma no choca | R-21 | Sí | B | U,I |
| ELE-09 | Dos pedidos con rangos cruzados | Enviarlos a la vez | Uno solo entra | R-21; SG1 | Sí | B | I |
| ELE-10 | Mesa con votos | Borrar mesa y comicio | Rechazado | R-20 | Sí | B | U,I |
| ELE-11 | Mesa con fiscales | Borrar mesa y comicio | Rechazado | R-20 | Sí | B | U,I |
| ELE-12 | Sin votos ni fiscales | Borrar mesa y comicio | Se borran | R-20; ele Comicios | Sí | B | U,I |
| ELE-13 | Mesa | Cargar blancos, nulos o votos negativos o no enteros | Rechazado | ele Votos | Sí | B | U |
| ELE-14 | Fuerza ajena al comicio | Cargarle votos | 400 | ele Votos; S015 | Sí | B | U |
| ELE-15 | Votos cargados | Cargar de nuevo | Reemplaza lo anterior | ele Votos | Sí | B | I |
| ELE-16 | Votos en varias mesas | Ver métricas | Por fuerza, blancos, nulos, emitidos, mesas con votos, participación sobre asignados | ele Votos | Sí | B | I |
| ELE-17 | — | Crear fiscal sin nombre | 400; DNI y teléfono opcionales | ele Fiscales | Sí | B | U |
| ELE-18 | — | Crear un fiscal | No crea cuenta de usuario | R-23 | Sí | B | I |
| ELE-19 | Mesa y fiscal | Franjas 07:59, 08:00, 18:00, 18:01 | Fuera de 08:00–18:00 se rechaza; los bordes entran | R-22 | Sí | B | U,I |
| ELE-20 | Mesa y fiscal | "hasta" menor o igual a "desde" | 400 | S016 criterios | Sí | B | U |
| ELE-21 | Mesa con franja | Otro fiscal en horario cruzado | Rechazado | R-22 | Sí | B | U,I |
| ELE-22 | Fiscal con franja | Misma franja en otra mesa | Rechazado | R-22 | Sí | B | U,I |
| ELE-23 | Franja cargada | Franja contigua | Entra | S016 criterios | Sí | B | U |
| ELE-24 | Dos franjas | Editar una para que se cruce | 409 | R-22; S016 | Sí | B | U,I |
| ELE-25 | Agenda cargada | Consultar una hora | Fiscal presente por mesa, o ninguno | ele Fiscales; S016 | Sí | B | I |
| ELE-26 | — | Franja u hora con formato que no es `HH:MM` | 400 | ele Fiscales | Sí | B | U |
| ELE-27 | — | Lista sin nombre, tipo válido o cantidad de lugares | 400 | ele Listas | Sí | C | U |
| ELE-28 | — | 0, 60 o 61 candidatos; orden repetido o con huecos | Entran de 1 a 60 con orden 1..N | ele Listas | Sí | C | U |
| ELE-29 | — | Notas de más de 2000 caracteres | 400 | ele Listas | Sí | C | U |
| ELE-30 | — | 11 suplentes; orden repetido o con huecos | 400 | ele Listas | Sí | C | U |
| ELE-31 | — | Alta, edición y baja de elección | Cada una queda auditada | acc Auditoría | Sí | B | U |
| ELE-32 | Administrador (E2E-07) | Mesa con rango, fiscal, votos, métricas, borrar | Solapamientos y borrados rechazados | plan E2E-07 | Sin ver | B | E |

## Mapa (MAP)

| ID | Precondición | Acción | Esperado | Fuente | Impl. | P | Tipo |
|---|---|---|---|---|---|---|---|
| MAP-01 | Sin token | Pedir cada ruta del mapa | 401 | R-03 | Sí | A | I,S |
| MAP-02 | Sin `territorio.view` | Pedir cada ruta | 403 | map; api | Sí | A | I,S |
| MAP-03 | Base migrada | Ver quién tiene `territorio.view` | Solo administrador | map; adr 0007 | Sí | A | I |
| MAP-04 | Con el permiso, sin rol administrador | `POST reubicar` | 403 | api Endpoints | Sí | A | I,S |
| MAP-05 | Encargado o consultor | Ver menú | No aparece Mapa | S018 criterios | Sí | C | E |
| MAP-06 | Zona con menos de 10 relevados | Pedir cada ruta | Solo totales y avance; sin desglose ni líder | R-15; adr 0007 | Sí | A | U,I,S |
| MAP-07 | 9 y 10 relevados; umbral distinto | Consultar | 9 oculta, 10 muestra; rige el umbral de la instancia | R-15 | Sí | A | U |
| MAP-08 | Zona grande con subgrupo chico | Ver cortes por sexo, edad, condición | El subgrupo va sin desglose | map Privacidad | Sí | A | I,S |
| MAP-09 | Zona bajo el umbral (E2E-06) | Ver panel y respuesta de red | Sin desglose en ninguno de los dos | R-15; plan E2E-06 | Sí | A | E,S |
| MAP-10 | Manzana con votantes | Ver la lista | Nombre, domicilio, si fue relevado; sin opción | R-17 | Sí | A | I,S |
| MAP-11 | Domicilio no resoluble | Ubicar | Pendiente con motivo, sin punto ni manzana | R-16 | Sí | B | U,I |
| MAP-12 | Calle parecida, no igual | Ubicar | Queda pendiente | R-16; S018 | Sí | B | U |
| MAP-13 | Hay pendientes | Ver sin ubicar | Cuántos son y por qué | map Ubicación | Sí | B | I |
| MAP-14 | Padrón ubicado | Sumar | Ubicados + sin ubicar + sin calcular = total | S018 criterios | Sí | B | U,I |
| MAP-15 | Capas cargadas | Importar; recalcular dos veces | Ubica solo; el segundo no cambia nada | map Ubicación; S018 | Sí | B | I |
| MAP-16 | Votante agregado a mano | Consultar antes de recalcular | Figura "sin calcular" | map Ubicación | Sí | B | I |
| MAP-17 | Empate de opciones | Colorear por líder | Sin líder | map Zonas | Sí | C | U |
| MAP-18 | Manzana | Abrir el panel | Muestra también su radio con las mismas métricas | map Zonas | Sí | B | U,I |
| MAP-19 | Radio con varias manzanas | Comparar | Es la suma de sus manzanas | S018 criterios | Sí | B | U,I |
| MAP-20 | — | Usar las rutas del mapa | Sin geometría en vivo ni pedidos a terceros | R-18 | Sí | B | U,S |
| MAP-21 | Carga de capas | Observar lo que sale del servidor | Nada del padrón | R-18 | Sí | B | U,S |
| MAP-22 | Fallecido ubicado y relevado | Ver zona y radio | No cuenta, salvo en fallecidos | R-13 | Sí | B | I |

## Preguntas

No son escenarios: falta una definición escrita.

| # | Pregunta |
|---|---|
| Q1 | ¿R-13 alcanza la cantidad de votantes por mesa, los contadores de ubicación del mapa y la lista de una manzana? |
| Q2 | ¿Qué mensaje debe recibir una cuenta inactiva sin contradecir "no revela si el usuario existe"? |
| Q3 | Resuelta (2026-12-31): tras un cierre por inactividad no se renueva ([acceso](../funcional/acceso.md)) |
| Q4 | Resuelta (2026-12-31): cambiar o resetear la clave cierra la sesión abierta ([acceso](../funcional/acceso.md)) |
| Q5 | ¿Puede un administrador quitarse su rol, o quedar la instancia sin administrador? |
| Q6 | Si una reimportación cambia el apellido de un límite de mesa, ¿R-21 debe seguir valiendo? (SG1 lo deja como riesgo) |
| Q7 | R-10 dice que el código no nombra partidos: ¿la carga inicial de opciones por migración es una excepción? |
| Q8 | ¿Qué respuesta corresponde a un `PUT` de relevamiento sin ningún campo, o con `version` no entera? |
| Q9 | ¿Qué debe pasar al importar un CSV con encabezados equivocados o sin filas válidas? |
| Q10 | ¿La revisión de deducción por resta, pendiente antes de abrir el mapa a otros roles, incluye los cortes dentro de una zona? |
| Q11 | ¿Qué operaciones exactas se auditan? (recalcular ubicaciones, opciones políticas) |
| Q12 | El comportamiento de E2E-08 y E2E-09 solo está en el plan: ¿se pasa a `docs/funcional/`? |
| Q13 | Abiertas en [pendientes](../claude-context/05-pendientes.md) y sin escenario propio: P9 (quién define las opciones), P11 (permisos sin uso), P13 (escrituras sin versión en elección y listas), P14 (borrar fiscal borra sus franjas), P15 (condiciones sin versión) |
| Q14 | E2E-08 pide un "aviso claro": ¿alcanza "No se pudo guardar:" seguido del texto técnico del navegador sin conexión? |
| Q15 | Si el relevamiento se guardó y fallan las condiciones, ¿qué debe decir el aviso? (hoy "No se pudo guardar") |
| Q16 | Ante una URL sin permiso, ¿redirigir o avisar? (hoy depende de la pantalla) |
| Q17 | Al vencer la sesión con el panel abierto, lo escrito y no guardado se descarta: ¿es aceptable? |
| Q18 | En un conflicto donde solo cambió la opción política, ¿el panel debe mostrarla? (por lectura, hoy muestra solo teléfono y observación) |
