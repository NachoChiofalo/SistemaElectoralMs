# 0007 — Umbral de privacidad aplicado en el servidor

**Estado:** aceptada (2026-10-08, [spec 018](../../specs/018-mapa-por-manzana/spec.md)).

## Contexto
El mapa agrega opinión política por manzana; con pocas personas un desglose identifica a alguien.

## Decisión
Con menos relevados que el umbral (10, configurable por instancia) una zona o subgrupo devuelve solo
votantes, relevados y avance. Se aplica en el servicio, no en la pantalla. En la etapa 1 el mapa es
solo del administrador.

## Consecuencias
Un test recorre las rutas. Antes de abrirlo a otros roles falta resolver la deducción por resta de
zonas visibles. El umbral no alcanza a la pantalla de Resultados.
