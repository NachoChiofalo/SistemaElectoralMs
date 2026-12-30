# Stack

| Parte | Tecnología |
|---|---|
| Servidor | Node `>=20 <23`, Express 4 |
| Base | PostgreSQL (Supabase), `pg` sin ORM, migraciones SQL por módulo |
| Frontend | JavaScript plano en `public/` |
| Tests | `node:test`; Playwright y axe en scripts manuales |
| Despliegue | Docker en Render |

```
src/core/      infraestructura: config, db, errores, logger, migraciones, app, estáticos, seguridad
src/modules/   un directorio por módulo: module.js, routes → service → repository, migrations/
public/        el web-admin, servido por el mismo proceso
scripts/       migraciones, seed, assets, verificaciones, mapa
test/          tests
specs/         detalle de las historias grandes
```

`core/` no conoce ningún módulo y los módulos no se importan los servicios entre sí: los reciben en
`services`. Hoy `territorio` reutiliza utilidades de `padron` (`CacheResultados`). Cómo sumar uno:
[agregar-modulo](agregar-modulo.md).
