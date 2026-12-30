# Despliegue

- Un servicio web Docker en Render; la base en Supabase. Hoy despliega
  `refactor/monolito-modular` (temporal, P2).
- Imagen: `Dockerfile` (usuario `node`, `tini`, sin devDependencies, `public/` tal cual). `.md` de
  la raíz quedan fuera; los de subcarpetas copiadas no, así que no va ningún `.md` en `public/`.
- El proceso **no arranca** si hay migraciones pendientes.
- **Orden para desplegar un cambio de esquema:** `npm run migrate:status` → backup →
  `npm run migrate` → push. ⏳ `render.yaml` sugiere que migra solo (P3).
- CI (`.github/workflows/deploy.yml`, se llama "CI"): solo `main`/`master`; instala, regenera assets
  y exige que no haya diferencias, tests con PostgreSQL 15, `npm audit`, build y arranque de la
  imagen. No despliega, no corre lint ni E2E.
- Salud: `GET /health` (503 si la base no responde).

## Variables

Documentadas en `.env.example`. Obligatorias: `DATABASE_URL` y `JWT_SECRET` (32 caracteres o más).
`NODE_ENV=production` en producción (P6). Para servidores chicos, `DB_POOL_MAX` (8) y
`NODE_OPTIONS=--max-old-space-size=256`.

## Puesta en marcha y primer usuario

Ver [README](../../README.md).

## Primera vez contra una base existente

Todas las migraciones son idempotentes, así que `npm run migrate` es seguro sobre una base con las
tablas del sistema anterior. `npm run migrate:adopt` marca migraciones **sin ejecutarlas** y puede
saltar datos sembrados: no usarlo salvo que haga falta.

## Contrato de la API

`scripts/api-snapshot.js` releva la forma de las respuestas de solo lectura y compara:

```bash
node scripts/api-snapshot.js --base http://localhost:8080 --out scripts/snapshots/before.json
```

```bash
node scripts/api-snapshot.js --base http://localhost:8080 --compare scripts/snapshots/before.json
```

Necesita `SNAPSHOT_USER` y `SNAPSHOT_PASS`. Correrlo antes y después de tocar rutas. No cubre escrituras y no hay línea de base versionada.
