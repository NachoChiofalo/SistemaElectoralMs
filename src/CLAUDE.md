# Backend: convenciones de `src/`

Reglas de negocio: [docs/claude-context/02-reglas.md](../docs/claude-context/02-reglas.md).

## No se rompen
- **Un solo pool.** `db` llega por `register`; nunca `new Pool()` ([ADR 0002](../docs/adr/0002-un-solo-pool.md)).
- **Dentro de `db.transaccion(fn)` todo va por `cliente`.** Lo que haya que releer, después de
  confirmar.
- **`process.env` solo se lee en `core/config.js`.**
- **Los errores se lanzan** (`errores.*` + `asyncHandler`); nada de `res.status(500).json(...)`.
- **Los módulos de datos declaran `requiresAuth: true`** y cada ruta su permiso.
- **Migraciones idempotentes** (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`); una aplicada no se edita.
- **Una escritura de relevamiento** no lee la fila para reenviar campos, no va en paralelo con otra
  a la misma fila, y compara `version` en la misma sentencia que escribe.
- **Toda escritura que afecta agregados invalida el caché** (`PadronService.cambio`). Si cambia rol,
  estado o contraseña, `sesiones.invalidarUsuario`.
- **Importar el padrón es COPY con backpressure**, nunca fila por fila.
- **Auditar lo que modifica datos** y paginar siempre con techo.

## Cortes
`routes` (HTTP, sin SQL) → `service` (reglas, sin `req`/`res` salvo para auditar) → `repository`
(SQL, sin HTTP).

## Dónde está cada cosa
| Necesitás | Está en |
|---|---|
| Config, pool, errores, logger, migraciones | `core/` |
| Montaje de la app y estáticos | `core/app.js`, `core/estaticos.js` |
| Sesión y permisos | `core/security/` |
| Lista de módulos (el orden importa) | `modules/index.js` |
| Importar y exportar | `modules/padron/importer.js`, `exporter.js` |
| Opciones políticas | `modules/padron/opciones.js` |
| Rango de una mesa | `modules/comicio/` (dos DNI, orden apellido, nombre, DNI) |
| Ubicación en el mapa y umbral | `modules/territorio/ubicacion.js`, `capas.js`, `aplicarUmbral` en `service.js` |

Antes de tocar sesión, importador o caché de resultados: [rendimiento](../docs/tecnico/rendimiento.md).
Para un módulo nuevo: [agregar-modulo](../docs/tecnico/agregar-modulo.md).
