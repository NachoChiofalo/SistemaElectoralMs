# 0009 — Auditoría de solo inserción en el motor

**Estado:** aceptada en el código (2026-10-07, [spec G6](../../specs/G6-auditoria-inmutable/spec.md));
⏳ aplicación en producción (P5).

## Contexto
La inmutabilidad dependía de que el repositorio no expusiera `UPDATE` ni `DELETE`.

## Decisión
Un disparador rechaza modificar o borrar `padron.auditoria`, y se revocan esos permisos al rol de la
aplicación.

## Consecuencias
Purgar o corregir registros requiere intervenir la base a propósito.
