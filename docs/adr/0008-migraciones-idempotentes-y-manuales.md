# 0008 — Migraciones idempotentes, aplicadas a mano

**Estado:** aceptada. Registrada después; runner en el código desde 2026-09-10.

## Contexto
El sistema anterior creaba tablas en cada arranque. La base existente ya tenía datos y no hay
staging.

## Decisión
SQL numerado por módulo, idempotente, registrado en `schema_migrations`; una aplicada no se edita.
El proceso no arranca con pendientes. Se aplican a mano antes de desplegar.

## Consecuencias
`migrate` directo es seguro sobre la base vieja, sin `adopt`. Si se despliega antes de migrar, el
deploy falla y sigue la versión anterior. `render.yaml` contradice "a mano" (P3).
