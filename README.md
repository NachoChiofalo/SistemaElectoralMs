# ÁGORA

Gestión del padrón electoral de una localidad: relevamientos, resultados, mapa, comicios, fiscales,
listas y auditoría. Un proceso Node 20 sirve la API y el frontend; la base es PostgreSQL en Supabase.

> ⚠️ `DATABASE_URL` de producción no se usa para desarrollar ni probar: `npm run migrate` escribe
> directo en la base que indique.

## Puesta en marcha

Requisitos: Node `>=20 <23` y una `DATABASE_URL` de Supabase.

```bash
npm install
cp .env.example .env          # completar DATABASE_URL y JWT_SECRET
npm run migrate
npm run dev
```

En http://localhost:8080.

Para generar un `JWT_SECRET`:

```bash
openssl rand -base64 48
```

### Primer usuario

```bash
npm run seed:usuarios
```

Crea el administrador si todavía no hay ninguno. La contraseña sale de
`ADMIN_PASSWORD` o, si no está definida, se genera y **se muestra una sola vez**.

### Con Docker

```bash
docker compose up app                 # contra Supabase, usando DATABASE_URL
docker compose --profile local up     # con un PostgreSQL en contenedor
```

## Documentación

| | |
|---|---|
| Guía de trabajo y comandos | [CLAUDE.md](CLAUDE.md) |
| Qué hace el sistema | [docs/funcional/](docs/funcional/README.md) |
| Stack, seguridad y despliegue | [docs/tecnico/](docs/tecnico/) |
| API, roles y datos | [docs/claude-context/06-api-y-datos.md](docs/claude-context/06-api-y-datos.md) |
| Decisiones | [docs/adr/](docs/adr/) |
| Cómo se trabaja | [docs/gestion/flujo-de-trabajo.md](docs/gestion/flujo-de-trabajo.md) |
| Avance e historias | [docs/gestion/plan-implementacion.md](docs/gestion/plan-implementacion.md) |

## Tests

`npm test` no necesita base. Los de migraciones e integración contra PostgreSQL real se activan con
una base descartable:

```bash
docker run -d --name pg-test -p 55432:5432 \
  -e POSTGRES_DB=test_migraciones -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test \
  postgres:15-alpine

DATABASE_URL_TEST=postgresql://test:test@localhost:55432/test_migraciones npm test
```

