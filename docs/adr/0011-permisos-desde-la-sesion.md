# 0011 — Los permisos se leen con el estado de sesión

**Estado:** aceptada (2026-12-30).

## Contexto
Las rutas autorizaban con los permisos grabados en el token: tras un cambio de rol seguían valiendo
los anteriores hasta que se emitiera otro (QA-001). [Acceso](../funcional/acceso.md) pide que el
cambio rija en el pedido siguiente.

## Decisión
La consulta de estado de sesión trae también los permisos del rol y esos son los que se comprueban.
Se descartó cerrar la sesión al cambiar el rol: interrumpe a quien está cargando.

## Consecuencias
Sin consultas nuevas: viajan en la que ya se hacía, cacheada según el
[ADR 0003](0003-sesion-en-memoria.md). El cambio de rol ya invalidaba esa caché. Un cambio de
permisos hecho directo en la base rige al vencer la caché.
