# Proyecto

**ÁGORA** — gestión del padrón electoral de una localidad: relevamiento de votantes, resultados,
comicios con mesas y votos, fiscales, listas, mapa por manzana y auditoría. ✅

- **Para quién:** se vende a un partido político para una localidad; cada cliente es una instancia
  aislada ([ADR 0006](../adr/0006-una-instancia-por-cliente.md)). ✅ como modelo escrito; el alta de
  una segunda instancia está pendiente (P4).
- **Dato sensible:** opinión política, teléfono y condiciones sociales de personas identificadas.
- **Forma:** un proceso Node 20 (monolito modular) sirve la API y el frontend. PostgreSQL en
  Supabase. Sin ORM, sin framework de frontend, sin bundler. ✅
- **Equipo:** una persona. Trabajo y documentación en español.

## Módulos (en orden de registro)

`auditoria` · `auth` (usuarios, roles, sesiones) · `padron` (votantes, relevamientos, resultados,
opciones políticas, importación y exportación) · `territorio` (mapa) · `listas` · `comicio` ·
`fiscales`. El orden real está en `src/modules/index.js`.

## Roles

`administrador`, `consultor`, `encargado_relevamiento`. Permisos en
[06-api-y-datos](06-api-y-datos.md#permisos).

## Ramas y despliegue

- Hoy despliega `refactor/monolito-modular` en Render. Es temporal.
- Objetivo acordado: desplegar desde `main` y trabajar en una rama `dev`. Falta hacerlo (P2).
- Detalle: [despliegue](../tecnico/despliegue.md).
