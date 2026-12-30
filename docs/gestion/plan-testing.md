# Plan de testing y QA

## Objetivo y alcance

Comprobar que el sistema cumple sus [reglas](../claude-context/02-reglas.md) y el comportamiento
[funcional](../funcional/README.md), empezando por lo que más daño hace si falla: datos personales
expuestos o relevamientos perdidos.

Entra: API, reglas, SQL, frontend, fallas de red, seguridad y privacidad. Queda afuera: pruebas
contra producción, mutación, fuzzing y dispositivos físicos.

## Qué ya existe

Medido el 2026-12-30 (Fase 0 de la reorganización), contra una base local descartable:

- `npm test` en Node 22: 381 pasan con `DATABASE_URL_TEST` después de `build:assets`. Sin
  regenerar assets falla 1 (H3); sin base se saltea el bloque de PostgreSQL real. En Node 20 no
  encontraba los tests (QA-005, corregido con `scripts/correr-tests.js`). El resto va en la historia 040.
- Cobertura con base: 86 % de líneas, 89 % de ramas. Débiles: `fiscales` (repositorio 34 %, rutas
  62 %), `comicio` (repositorio 50 %, rutas 62 %), `sessions.js` 46 %, `auth` (rutas 56 %),
  auditoría (repositorio 29 %). Los componentes de `public/` no se miden.
- Manuales: `verificar-frontend.js` sin violaciones graves; `verificar-mapa.js` 14/14;
  `verificar-componentes.js` 89/90 (P17).
- `api-snapshot.js` sin línea de base versionada; no cubre escrituras.
- CI: tests con PostgreSQL 15, assets, `npm audit` y arranque de la imagen. Sin lint ni E2E.

## Principios

- El esperado sale de una **regla escrita**, no de lo que hace el código. Lo no definido no se
  testea: es una pregunta.
- No se toca producción ni se debilitan, borran o saltean tests existentes.
- Un bug queda como fallo conocido con su ID y se escribe el hallazgo; no se corrige sin revisión.
- Nunca datos de producción; solo PostgreSQL local y datos sintéticos.
- No se dice que algo pasa sin haberlo ejecutado.

## Agentes, permisos y comandos

| Agente | Herramientas | Escribe en |
|---|---|---|
| `analista-escenarios` | Read, Grep, Glob, Write, Edit | `docs/qa/` |
| `auditor-seguridad` | Read, Grep, Glob, Write, Edit | `docs/qa/` |
| `tester-backend` | + Bash | `test/qa/`, `docs/qa/` |
| `tester-frontend` | + Bash | `test/e2e/`, `docs/qa/` |

El hook limita `Write` y `Edit`, **no Bash**: en los testers el límite por Bash es solo una
instrucción. Comandos: `/qa-matriz`, `/qa-probar`, `/qa-regresion`, `/qa-seguridad`.

## Entorno

PostgreSQL local descartable, migrado y cargado con `scripts/datos-prueba-*`, con un usuario por rol.
`DATABASE_URL` y `DATABASE_URL_TEST` se fijan en el entorno (nunca desde `.env`). La instancia demo
(historia 021) podrá usarse después para pruebas manuales.

## Prioridad por riesgo

| Prioridad | Qué | Si falla |
|---|---|---|
| P-A | Token y permisos por ruta y rol (R-03, R-14) | Fuga del padrón con opinión política |
| P-A | Umbral y lista del mapa (R-15, R-17) | Se identifica qué vota una persona |
| P-A | Versión y escritura parcial (R-11, R-12) | Relevamientos pisados en silencio |
| P-A | Sesión única, revocación, login (R-04) | Acceso indebido o autoría falsa |
| P-B | Importar, migraciones, auditoría (R-19) | Padrón dañado, sin rastro |
| P-B | Fallecidos y opciones (R-10, R-13) | Resultados mal calculados |
| P-B | Elección (R-20 a R-23) | Votos o asignaciones incorrectos |
| P-C | Accesibilidad, diseño, listas | Uso incómodo |

## Fases

| # | Fase | Resultado | Cómo |
|---|---|---|---|
| 1 | Matriz de escenarios | `docs/qa/matriz.md` | `/qa-matriz` |
| 2 | Cobertura contra los tests existentes | `docs/qa/cobertura.md` | `/qa-matriz` |
| 3 | Tests por capa, por prioridad (P-A primero) | `test/qa/` | `/qa-probar` |
| 4 | E2E y fallas de red | `test/e2e/` | `/qa-probar` |
| 5 | Seguridad y privacidad | hallazgos | `/qa-seguridad` |
| 6 | Consolidación | hallazgos e informe | `/qa-regresion` |

Se frena al final de cada fase para revisar.

## Escenarios E2E

| ID | Recorrido | Comprueba |
|---|---|---|
| E2E-01 | Entrar, buscar un votante, marcar opción, cargar teléfono y observación, recargar | Los tres valores quedan |
| E2E-02 | Dos usuarios sobre la misma ficha | 409, lo escrito no se pierde |
| E2E-03 | Segundo login de la misma cuenta | La primera sesión se cierra |
| E2E-04 | Encargado y consultor recorren menú y URL directas | Solo ven lo permitido |
| E2E-05 | Importar un CSV y ver padrón, resultados y mapa | Totales coherentes; fallecidos fuera |
| E2E-06 | Mapa con una zona bajo el umbral | Sin desglose, tampoco en la respuesta |
| E2E-07 | Comicio: mesa con rango, fiscal, votos, métricas, borrar | Solapamientos y borrados rechazados |
| E2E-08 | Guardar sin conexión, con respuesta lenta y con 500 | Aviso claro, sin datos perdidos ni 409 propio |
| E2E-09 | Sesión vencida con el panel abierto | Vuelve a login sin guardar a ciegas |

## Hallazgos

Formato y lugar en [hallazgos](../qa/hallazgos.md#formato-de-un-hallazgo-nuevo).

## CI y pruebas programadas

| Prueba | Cuándo | ¿Vale la pena? |
|---|---|---|
| Build de assets, tests, arranque de imagen | Cada PR | Ya existe; falta que corra en `dev` (040) |
| Lint y formato | Cada PR | Sí (044) |
| E2E con base descartable y `verificar-*` | Cada PR | Sí (046) |
| Carga sobre `resultados/*` | A pedido, antes de una jornada | Sí, por el servidor chico (047) |
| Análisis estático (CodeQL) | Programado | Opcional: gratis en repo público; revisar si pasa a privado |
| Fuzzing y mutación | — | No: el costo no se justifica con una persona |

## Criterios de salida

- Todo escenario P-A con test ejecutado, o con la razón por la que no.
- Ningún hallazgo crítico o alto sin decisión (corregir o aceptar el riesgo, por escrito).
- `npm test` en verde, salvo fallos conocidos con ID.
- Informe en `docs/qa/informes/` con lo que no se pudo verificar.
