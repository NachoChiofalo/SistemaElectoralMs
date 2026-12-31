# API y datos

Respuestas con forma `{ success, data | message }`. Las escrituras de error salen del manejador
central (`core/errors`). La fuente exacta son los `routes.js` de cada módulo.

## Endpoints

Todos exigen token salvo `POST /api/auth/login`, `/logout`, `/refresh` y `GET /health`.

| Prefijo | Rutas | Acceso |
|---|---|---|
| `/api/auth` | `POST login, logout, refresh, verify`; `GET me` | público o sesión |
| `/api/users` | `GET/PUT profile`, `POST change-password` | sesión |
| `/api/users` | `GET /, roles`; `POST /`; `PUT /:id`; `PATCH /:id/status`; `POST /:id/reset-password` | administrador |
| `/api/padron` | `GET votantes, votantes/:dni, relevamientos/:dni, cambios, estado, health, configuracion, filtros, estadisticas, detalle-votante/:dni, condiciones-especiales` | `padron.view` |
| `/api/padron` | `PUT relevamientos/:dni` | `padron.relevamiento` |
| `/api/padron` | `POST votantes, importar-csv, detalle-votante`; `DELETE detalle-votante/:dni` | `padron.edit` |
| `/api/padron` | `GET resultados/{estadisticas-avanzadas, por-sexo, por-rango-etario, por-circuito, condiciones-detalladas, por-familia}` | `resultados.view` |
| `/api/padron` | `GET estadisticas-condiciones-especiales` | `padron.view` o `resultados.view` |
| `/api/padron` | `GET opciones-politicas` | `padron.view`, `resultados.view` o `dashboard.view` |
| `/api/padron` | `POST/PATCH/DELETE opciones-politicas`; `GET exportar-padron, exportar-relevamientos` | administrador |
| `/api/padron/auditoria` | `GET /, estadisticas, /:id` | `admin.system` |
| `/api/territorio` | `GET geometria, estadisticas, zonas/:tipo/:id, manzanas/:id/votantes, sin-ubicar` | `territorio.view` |
| `/api/territorio` | `POST reubicar` | `territorio.view` y administrador |
| `/api/listas` | `GET`; `POST/PUT/DELETE` | `listas.view` / `listas.edit` |
| `/api/comicio` | fuerzas, comicios, mesas, votos, métricas | `comicio.view` / `comicio.edit` |
| `/api/fiscales` | fiscales, asignaciones por mesa, agenda por comicio | `fiscales.view` / `fiscales.edit` |
| `/health` | solo `status`: `OK` o `DEGRADED` (503) | público |

## Permisos

| Rol | Permisos |
|---|---|
| `administrador` | todos (cada migración de permisos nuevos se los asigna) |
| `consultor` | `dashboard.view`, `resultados.view`, `resultados.export` |
| `encargado_relevamiento` | `dashboard.view`, `padron.view`, `padron.edit`, `padron.relevamiento` |

El servidor autoriza con los permisos del rol actual, no con los del token ([ADR 0011](../adr/0011-permisos-desde-la-sesion.md)).

## Esquema

| Esquema | Tablas |
|---|---|
| `public` | `usuarios`, `roles`, `permisos`, `rol_permisos`, `active_sessions`, `refresh_tokens`, `token_blacklist`, `schema_migrations` |
| `padron` | `votantes` (PK `dni`), `relevamientos` (uno por DNI, con `version` y autoría; incluye las condiciones especiales), `opciones_politicas`, `auditoria` |
| `elecciones` | `listas`, `candidatos`, `suplentes`, `comicios`, `fuerzas`, `comicio_fuerzas`, `mesas`, `votos_fuerza`, `fiscales`, `fiscal_asignaciones` |
| `territorio` | `configuracion`, `sectores`, `manzanas`, `calles_tramos`, `ubicaciones` |

Las migraciones `comicio/001` y `002` crean además `comicio_listas` y `votos_lista`, reemplazadas
por las tablas de fuerzas. ⏳ No se verificó si siguen existiendo en producción (P5).

## Estados

- **Ubicación de un votante** (`territorio.ubicaciones.estado`): `ok` tiene manzana; cualquier otro
  es un motivo de pendiente y no la tiene (lo impide la base). Sin fila = "sin calcular".
- **Usuario:** activo o inactivo.
