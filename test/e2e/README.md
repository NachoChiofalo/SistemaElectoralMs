# Pruebas E2E

Fase 4 del [plan de testing](../../docs/gestion/plan-testing.md). Terminan en `.e2e.js`: `npm test` no
las toma y el CI todavía no las corre (historia 046).

Cada archivo levanta la aplicación real en su propio proceso, crea una base propia en el servidor de
`DATABASE_URL_TEST`, la migra, la carga con datos sintéticos, maneja un Chromium ya instalado y borra la
base al terminar. No lee ningún `.env`, no usa la red y se niega a correr contra una base que no sea
localhost (R-01).

## Cómo correrlas

Con un PostgreSQL local descartable (15 o 16) donde el usuario pueda crear bases:

```bash
export DATABASE_URL_TEST=postgres://postgres@127.0.0.1:54329/postgres
export DATABASE_URL=$DATABASE_URL_TEST   # nunca dejar que se lea la de .env
node --test --test-concurrency=1 test/e2e/*.e2e.js
```

El navegador es `/opt/pw-browsers/chromium`; en otra máquina, `E2E_CHROMIUM=/ruta/al/chrome`. No se
instalan navegadores desde acá.

## Archivos

| Archivo | Recorridos |
|---|---|
| `padron.e2e.js` | E2E-01, E2E-02 |
| `red.e2e.js` | E2E-08 (sin conexión, lento, 500, 429) |
| `sesion.e2e.js` | E2E-03, E2E-09 |
| `permisos.e2e.js` | E2E-04, ACC-14 |
| `importar.e2e.js` | E2E-05 |
| `mapa.e2e.js` | E2E-06 |
| `comicio.e2e.js` | E2E-07 |
| `listas.e2e.js` | Foco del teclado en Listas (FE-037) |
| `ayuda.js`, `territorio-sintetico.js` | Apoyo; no son pruebas |

Las pruebas marcadas `todo` son fallos conocidos (`QA-00x` en
[hallazgos](../../docs/qa/hallazgos.md)): se ejecutan y fallan sin romper la corrida. Al corregir uno,
quitar su `todo`.

`comicio.e2e.js` es un solo recorrido: sus pruebas dependen del orden y no sirve filtrarlas de a una.
