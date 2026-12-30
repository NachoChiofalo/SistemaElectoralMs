# Fase 0 — Análisis inicial

Fecha del análisis: 2026-12-30 (fecha UTC de la sesión). Commit analizado: `5ba9b48`.
Solo lectura: lo único que se creó es este archivo, en la rama `claude/fase0-analisis`
(sin commit ni push).

**Marcas:** ✅ confirmado en código, documento, git o ejecución · ⏳ no se pudo confirmar.

---

## 0. Antes de seguir: cinco cosas urgentes

No son parte de la reorganización, pero conviene decidirlas ya. No se corrigió nada.

| # | Hallazgo | Evidencia |
|---|---|---|
| H1 | ✅ **El repositorio de GitHub es público** y versiona nombres de usuarios reales, una ruta local con backups y la auditoría de vulnerabilidades (con ubicación y forma de explotarlas, algunas todavía abiertas). | API de GitHub (`visibility: public`); `docs/BACKLOG.md`, `BACKLOG-*.md` |
| H2 | ✅ **`main` está 82 commits atrás.** El trabajo vive en `refactor/monolito-modular`, que hoy es igual al commit analizado. ✅ Render despliega hoy `refactor/monolito-modular` (dato del dueño); es temporal. | `git rev-list`; último commit de `main`: `5e79c76` (2026-09-09) |
| H3 | ✅ **El CI no corrió sobre esos 82 commits** (solo corre en push o PR hacia `main`/`master`), y **fallaría**: en un checkout Linux falla el test del `?v=` y el paso `git diff --exit-code -- public/`. | §4; historial de Actions |
| H4 | ⏳ **Producción corría con `NODE_ENV=development`** según logs del 2026-10-15 (ítem 029, sin tomar). No se sabe si ya se corrigió en el panel de Render. | `docs/BACKLOG.md` 029 |
| H5 | ✅ `.gitignore` tiene marcadores de conflicto de merge sin resolver. | `.gitignore:78-81` |

---

## 1. Qué es el proyecto

| Tema | Estado actual |
|---|---|
| Objetivo | ✅ Gestión de padrón electoral, relevamientos, resultados, comicio/mesas, fiscales, listas, mapa territorial y auditoría. Nombre del producto: ÁGORA. |
| Usuarios | ✅ Roles `administrador`, `consultor`, `encargado_relevamiento`. ✅ Se usa con datos reales (padrón de Alcira, ~5.500 votantes, según el backlog). ⏳ Cuántas personas lo usan hoy y si hay un cliente formal. ✅ Lo desarrolla una sola persona. |
| Dato sensible | ✅ Opinión política, teléfono y ayuda social por persona (spec 021 cita la ley 25.326). |
| Stack | ✅ Node 20 (`>=20 <23`), Express 4, `pg` sin ORM, PostgreSQL en Supabase, frontend JS plano sin framework ni bundler, `node:test`, Playwright + axe como scripts manuales. |
| Arquitectura | ✅ Monolito modular, un proceso y un pool. `src/core/` + módulos `auditoria`, `auth`, `padron`, `territorio`, `listas`, `comicio`, `fiscales`. Capas `routes → service → repository`. |
| Levantar | ✅ `npm install`, `.env` desde `.env.example`, `npm run migrate`, `npm run seed:usuarios`, `npm run dev`. |
| Probar | ✅ `npm test` (+ `DATABASE_URL_TEST` para Postgres real) y `scripts/verificar-*.js`. |
| Desplegar | ✅ Docker en Render; las migraciones se corren a mano antes del deploy. `render.yaml` declara un `dockerCommand` que el servicio real no sigue (`CLAUDE.md`, ítem 029). |
| Entornos | ✅ No hay staging: la `DATABASE_URL` de trabajo es producción (`CLAUDE.md`). La spec 021 propone una instancia `demo`, no hecha. |

---

## 2. Inventario de documentación

| Documento | Líneas | Contiene | Vigencia |
|---|---|---|---|
| `CLAUDE.md` | 333 | Reglas inviolables, mapa del código, comandos, rendimiento, deuda | **Vigente en lo esencial**, con errores: dice que la CSP tiene `'unsafe-inline'` en `script-src` (es `'self'`, `src/core/app.js`); "~330 tests" (son 381); el bloque de deuda nombra PJ/UCR como colores fijos. Demasiado largo para cargarse siempre. |
| `README.md` | 318 | Arquitectura, puesta en marcha, migraciones, API, roles, variables | **Desactualizado**: muestra 3 de 7 módulos, "55 tests", faltan endpoints y permisos de listas, comicio, fiscales, territorio y opciones. |
| `docs/BACKLOG.md` | 1182 | Ítems `0NN`, grupos `G1–G8`, tablas FE/BE/DB, historia de tandas, "lo que no hacemos" | **Fuente actual de tareas**, con contradicciones (abajo). |
| `BACKLOG-FRONTEND.md` | 677 | Detalle de hallazgos `FE-` | **Histórico**: dice "nada corregido"; el estado real está en `docs/BACKLOG.md`. |
| `BACKLOG-BACKEND.md` | 651 | Detalle `BE-` | Ídem. |
| `BACKLOG-DB.md` | 570 | Detalle `DB-` | Ídem. |
| `docs/SDD.md` | 96 | Ciclo spec → plan → tareas | **Vigente.** |
| `docs/DESIGN.md` | 89 | Dirección visual y reglas verificables | **Vigente** (se declara subordinado al CSS). |
| `docs/FRONTEND.md` | 241 | Por qué el frontend es así, build, deuda | **Parcial**: su "Deuda conocida" da por abiertos el XSS del padrón (001, cerrado), `unsafe-inline` en scripts (002) y `.stat-card` (005). |
| `docs/IDENTIDAD.md` | 129 | Paleta, tipografía, logo | **Parcial**: la tipografía describe Inter; hoy es Geist (lo aclara el propio texto). |
| `docs/MULTIUSUARIO.md` | 314 | Mecanismo de concurrencia | **Mecanismo vigente**; la sección "Estado" está vieja (da migraciones 003/004 sin aplicar y habla de 130 tests). |
| `docs/AGREGAR-MODULO.md` | 184 | Contrato de módulo | **Parcial**: cita `public/fiscales.html` (no existe), ejemplo con fiscales en el esquema `padron`, lista de módulos vieja. |
| `specs/` (13 carpetas + plantilla) | — | Qué, cómo y tareas por trabajo | Registro histórico útil; **los encabezados de estado no son confiables** (§3). |

### Contradicciones y duplicaciones detectadas

| Tema | Una fuente dice | Otra dice |
|---|---|---|
| G6 (auditoría inmutable) | Aplicada en producción el 2026-10-07 (`BACKLOG.md`, arriba) | "Sin aplicar en producción" (misma hoja, bloque G6); tareas sin tachar; spec en "borrador" |
| 026 | 🔴 No tomado (marca del título) | Implementada en el cliente (mismo ítem y su spec) |
| 012 | "Falta aplicar las migraciones" (spec, `MULTIUSUARIO.md`) | Aplicadas y en uso (`BACKLOG.md`) |
| 015, 016, 017 | "aprobada" (specs) | ⬛ hechas (`BACKLOG.md`) |
| G5 | "Falta DB-005" | DB-005 hecho (mismo archivo) |
| Backups de tareas | `BACKLOG.md` menciona `BACKLOG-UNIFICADO.md` | No existe |
| 018 | Criterios candidatos con Georef | El propio ítem dice que Georef no sirve |
| Reglas del proyecto | Repetidas entre `CLAUDE.md`, `README.md`, `AGREGAR-MODULO.md` y `FRONTEND.md` | — |
| Render | `render.yaml` corre `migrate` al arrancar | `CLAUDE.md`: no corre |

---

## 3. Estado real de avance

"Hecho" significa hecho **en el código**. Salvo donde un documento lo afirma, ⏳ no se
puede confirmar qué está desplegado.

### Funcionalidades

| Funcionalidad | Estado | Evidencia |
|---|---|---|
| Autenticación, sesión única, inactividad | ✅ hecha | `src/core/security/`, `test/auth.test.js`, `jwt.test.js` |
| Usuarios, roles, permisos | ✅ hecha | `src/modules/auth/`, `test/permisos.test.js` |
| Auditoría | ✅ hecha | `src/modules/auditoria/`, `test/auditoria.test.js` |
| Padrón: listado, filtros, ficha, importación, exportación | ✅ hecha | `src/modules/padron/`, `test/padron.test.js`; filtros nuevos `dbd1302`, `5ba9b48` |
| Resultados y familias por apellido (019) | ✅ hecha | `padron/routes.js`, spec 019 cerrada |
| Listas electorales (017) | ✅ hecha | `src/modules/listas/`, `test/listas.test.js` |
| Comicio, mesas, votos (015) | ✅ hecha | `src/modules/comicio/`, `test/comicio.test.js` |
| Fiscales y calendario (016) | ✅ hecha; la pantalla hoy vive dentro de Comicio | `src/modules/fiscales/`, `test/fiscales.test.js` |
| Opciones políticas configurables (021, fases 2–4) | ✅ código · ⏳ despliegue | `padron/opciones.js`, migración `009`, `configuracion.html` |
| Instancia por municipio (021: `demo`, scripts, runbooks) | pendiente | plan 021; decisiones D1–D7 abiertas |
| Mapa por manzana (018, etapa 1) | ✅ código · ⏳ despliegue (tareas 8.1–8.5 sin tachar) | `src/modules/territorio/`, `test/territorio.test.js` |

### Trabajos del backlog

| ID | Estado | Falta |
|---|---|---|
| 001, 004, 005, 011, 013, 019 | ✅ hecho | — |
| 002 CSP | 🟡 código hecho | smoke manual y snapshot de contrato |
| 003 Tests con Postgres | 🟡 | comicio y fiscales por HTTP contra base real |
| 012 Multiusuario | 🟡 en uso | medir 409 (3.6); snapshot |
| 018 Mapa | 🟡 | despliegue y revisión en ventana angosta |
| 021 Instancias | 🟡 | ver arriba |
| 026 Pantalla coherente | 🟡 | prueba Playwright; una semana sin 409 propio |
| G1, G3 | 🟡 hechos | snapshot de contrato / smoke |
| G6 | 🟡 ⏳ | aclarar si está aplicada en producción |
| G2, G4, G7 | ✅ hecho (según `BACKLOG.md`) | G8 ídem |
| G5 | 🟡 ⏳ | aclarar qué queda |
| 006, 009, 010, 014, 020, 022, 023, 024, 025, 027, 028, 029, 030, 031 | pendiente | 030 verificado: `irAPagina` no acota la página (`PadronComponent.js`) |

Los 126 hallazgos FE/BE/DB tienen su marca individual en `docs/BACKLOG.md`. **No se
re-verificaron uno por uno** contra el código (⏳).

---

## 4. Testing y CI

### Resultado de ejecutarlos (en una copia, contra Postgres 16 local descartable, borrado al terminar)

| Comando | Resultado |
|---|---|
| `npm test` sin base | ✅ 345 tests: 343 pasan, **1 falla**, 1 salteado |
| `npm test` con `DATABASE_URL_TEST`, después de `build:assets` | ✅ 381 pasan, 0 fallan, 0 salteados |
| `npm run migrate` sobre base vacía | ✅ 38 migraciones aplicadas; el servidor levanta y `/health` responde OK |
| `npm run build:assets` | ✅ corre, pero **deja 116 archivos modificados** en `public/` |
| `verificar-frontend.js` | ✅ 0 violaciones axe serias/críticas, 0 pantallas con scroll horizontal |
| `verificar-componentes.js` | ❌ 89/90. Falla: "Resultados: ninguna tabla de las tarjetas de gráficos se desplaza ni recorta columnas" (`[0,4,0]`) |
| `verificar-mapa.js` | ✅ 14/14 |
| `api-snapshot.js` | ✅ releva 28 endpoints; no hay línea de base versionada para comparar |

**Causa del test que falla** ✅: los `?v=` versionados se calcularon sobre archivos con fin
de línea CRLF (el `sha256` en CRLF coincide con el valor del HTML, el de LF no). No hay
regla `eol=lf` en `.gitattributes`.

**Salvedades:** los tres scripts de navegador se corrieron con el Playwright preinstalado
del entorno (el del proyecto busca un Chromium que acá no está), con datos sintéticos y
tema oscuro. CI usa Postgres 15. La falla de `verificar-componentes` habría que
confirmarla en la máquina de desarrollo.

### CI

✅ Un workflow (`.github/workflows/deploy.yml`, llamado "CI"): `npm ci`, `build:assets` +
árbol limpio, `npm test` con Postgres, `npm audit`, build de la imagen y arranque con y sin
base. **No hay lint, formato ni E2E.** No despliega, a pesar del nombre del archivo.
⏳ No se pudo leer la protección de ramas.

### Zonas riesgosas con poca cobertura (líneas, con Postgres)

Total: 86 % líneas · 89 % ramas · 85 % funciones.

| Zona | Líneas | Riesgo |
|---|---|---|
| `fiscales/repository` · `service` · `routes` | 34 · 62 · 62 % | Solapamientos de franjas |
| `comicio/repository` · `service` · `routes` | 50 · 73 · 62 % | Carga de votos: resultados electorales |
| `core/security/sessions.js` | 46 % | Sostiene autenticación y sesión única |
| `auth/routes` · `repository` | 56 · 63 % | Login, refresh, usuarios |
| `auditoria/repository` | 29 % | Atribución de cambios |
| `public/src/components/*` | no se mide | Se revisa por análisis estático; no hay tests de comportamiento (ahí nació 026) |
| E2E y fallas de red | — | No existen en CI |

---

## 5. Configuración de Claude

✅ Solo existe `CLAUDE.md` en la raíz. **No hay** `.claude/` (comandos, agentes, hooks,
skills, `settings.json`), ni `CLAUDE.md` por carpeta, ni plantilla de PR. No hay nada que
impida a una sesión leer `.env`.

---

## 6. Gestión

| Tema | Estado |
|---|---|
| Tareas | ✅ `docs/BACKLOG.md` + `specs/`. |
| GitHub Issues | ✅ No hay issues; solo PRs. #1, #3 y #7 siguen abiertos (viejos, ⏳ si se cierran). |
| Jira | Sin referencias en el repo. ✅ Decidido: las tareas se llevarán en Jira o Trello mediante su conector (⏳ cuál; ninguno está conectado hoy). |
| Notion | ✅ Hay una base "Tareas" (Ingenia Solutions), pero ningún proyecto de este sistema. La tarea "Rearmar contexto del proyecto para Claude Code" está asociada a otro proyecto (⏳ si se refiere a este). No se modificó nada. |
| Ramas | ✅ `main`, `refactor/monolito-modular`, ramas `claude/*`. ✅ Hoy despliega `refactor/monolito-modular`. Objetivo: `main` como producción y `dev` como integración (todavía no existen así). |
| Commits | ✅ En español, descriptivos, sin convención fija; algunos llevan ID (`018 F6: …`). Varios llevan `Co-Authored-By: Claude`. ✅ Desde ahora, commits y PR **sin atribución a Claude**; el historial no se reescribe. |
| PR | ✅ Se usaron hasta marzo de 2026; desde entonces se empuja directo. |
| Equipo | ✅ En git, una persona (`nacho`/`Ignacio`) más commits de Copilot y Claude. ✅ Confirmado: trabaja solo. |

---

## 7. Mapa de migración (propuesto)

"Archivar" = mover a `docs/archivo/` sin borrar.

| Origen | Destino | Acción |
|---|---|---|
| `CLAUDE.md` — Reglas que no se rompen | `docs/claude-context/02-reglas.md` (negocio y técnicas transversales) + `src/CLAUDE.md` (backend) + `public/CLAUDE.md` (frontend) | Mover y repartir; cada regla en un solo lugar |
| `CLAUDE.md` — "por qué" de cada regla (bugs que las originaron) | `docs/adr/` | Mover |
| `CLAUDE.md` — Mapa y Comandos | `CLAUDE.md` raíz | Resumir; comandos verificados |
| `CLAUDE.md` — Rendimiento | `docs/tecnico/rendimiento.md` + ADR | Mover |
| `CLAUDE.md` — Contrato de la API, Cómo se trabaja, Agregar un módulo | `CLAUDE.md` raíz (enlaces y flujo) | Fusionar |
| `CLAUDE.md` — Deuda conocida | `05-pendientes.md` y plan de US | Fusionar |
| `README.md` | `README.md` | Resumir: qué es, cómo levantar, enlaces |
| `README.md` — API, roles, sesiones, migraciones, variables | `docs/funcional/`, `docs/tecnico/` | Mover y actualizar contra el código |
| `docs/BACKLOG.md` — ítems `0NN` y `Gx` | `docs/gestion/plan-implementacion.md` | Mover, mismo ID, una fila por historia |
| `docs/BACKLOG.md` — tablas FE/BE/DB | `docs/qa/hallazgos.md` | Mover con su estado |
| `docs/BACKLOG.md` — historia de tandas y decisiones | `docs/adr/` y `04-decisiones.md`; texto original a `docs/archivo/` | Resumir + archivar |
| `docs/BACKLOG.md` — "Lo que decidimos NO hacer" | ADR | Mover |
| `docs/BACKLOG.md` (archivo) | `docs/archivo/BACKLOG.md` | Archivar, para que haya una sola fuente |
| `BACKLOG-{FRONTEND,BACKEND,DB}.md` | `docs/archivo/` (enlazados desde `hallazgos.md`) | Archivar sin editar (ver H1) |
| `docs/SDD.md` | `docs/gestion/flujo-de-trabajo.md` | Fusionar con el flujo de historias |
| `specs/` | `specs/` | Se quedan; se enlazan desde el plan y se corrige solo su línea de estado |
| `docs/MULTIUSUARIO.md` | `docs/funcional/multiusuario.md` + `docs/tecnico/concurrencia.md` + ADR | Repartir; la sección "Estado" va al plan |
| `docs/DESIGN.md` | `docs/tecnico/diseno.md` | Mover |
| `docs/IDENTIDAD.md` | `docs/tecnico/identidad.md` | Mover; actualizar tipografía |
| `docs/FRONTEND.md` | `docs/tecnico/frontend.md` + `public/CLAUDE.md` | Repartir; descartar la deuda ya cerrada |
| `docs/AGREGAR-MODULO.md` | `docs/tecnico/agregar-modulo.md` | Mover y actualizar |

Antes de mover nada: hay tests y comentarios de código que pueden referenciar estas rutas.
Se revisa en la Fase 1 y, si obligan a tocar código, se avisa antes. Hoy las referencias encontradas son solo comentarios en `src/`, `test/` y `scripts/`.

---

## 8. Propuesta adaptada

El proyecto es chico y, hasta donde muestra git, lo lleva una persona con asistentes.

| Parte del método | Propuesta |
|---|---|
| `docs/funcional/` | Un archivo por dominio: acceso, padrón, resultados, comicio-fiscales-listas, mapa. Se escribe desde specs, reglas y código; lo que solo sale del código va ⏳. |
| `docs/claude-context/` | Cinco: `01-proyecto`, `02-reglas` (estos dos se importan siempre), `03-glosario`, `04-decisiones`, `05-pendientes`; más `06-api-y-datos` a demanda. Sin archivos de pantallas ni sincronización. |
| `CLAUDE.md` por carpeta | `src/` y `public/`. |
| `docs/adr/` | 8–10 retroactivos con evidencia (monolito modular, pool único, caché de sesión en proceso, concurrencia por `version`, sin framework de frontend, instancia por municipio, umbral de privacidad, migraciones manuales). |
| Plan de US | Conservar los IDs actuales (`012`, `G1`). Sin reparto entre desarrolladores ni sprints (trabaja una persona): orden por prioridad e hitos. Se refleja en Jira o Trello. |
| SDD | Se mantiene: `specs/` es el detalle de una historia grande. |
| Agentes QA | Cuatro: escenarios y cobertura (uno solo), seguridad, tester backend, tester frontend/E2E. La consolidación la hace `/qa-regresion`. |
| Comandos | Los cinco pedidos. |
| Skills | Ninguna por ahora. Candidata futura: alta o migración de instancia, cuando exista 021. |
| CI | Sumar lint y formato (hoy no hay; aplicarlos cambia muchos archivos, va en PR propio), correr en la rama de integración y sumar los `verificar-*` como E2E simulada. A pedido: carga sobre `resultados/*`. Sin fuzzing ni mutación por ahora. |

---

## 9. Respuestas y preguntas abiertas

### Respondido

- **Ramas:** hoy despliega `refactor/monolito-modular`, de forma temporal. Destino: `main` para
  despliegue y `dev` para los cambios. El cambio de rama se hará como una historia del plan
  (incluye Render, el CI y el arreglo de H3, para que no falle al llegar a `main`).
- **Equipo:** una sola persona.
- **Tareas:** Jira o Trello, por su conector.
- **Atribución:** ni commits ni PR llevan atribución a Claude.

- **Fuente de verdad:** aceptada la precedencia reglas inviolables → `docs/funcional/` → ADR →
  `claude-context/` → `specs/`; si el código contradice un documento, se anota y decide la persona.
- **Repo público:** no se recuerda por qué es público; sigue sin decidirse (P1).

Lo abierto pasó a [claude-context/05-pendientes.md](claude-context/05-pendientes.md).

### Cambios al mapa de migración hechos en la Fase 1

- Las convenciones de frontend van en `.claude/rules/frontend.md` y no en `public/CLAUDE.md`,
  porque `public/` se sirve por web.
- En la Fase 2, `docs/BACKLOG.md` y los `BACKLOG-*.md` pasaron a `docs/archivo/`, y las tablas de
  hallazgos a `docs/qa/hallazgos.md`.
