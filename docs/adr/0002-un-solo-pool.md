# 0002 — Un solo pool de PostgreSQL

**Estado:** aceptada. Registrada después; en el código desde 2026-09-10.

## Contexto
La versión anterior tenía ocho pools. Supabase limita las conexiones.

## Decisión
Un único pool (`core/db.js`, máximo 8 por defecto) inyectado como `db` en `register`. Nunca
`new Pool()`. Dentro de `db.transaccion(fn)` todo se lee y escribe con el `cliente`.

## Consecuencias
Leer por el pool dentro de una transacción devuelve datos viejos: pasó en
`ComicioRepository.reemplazarVotos`, que respondía con los valores anteriores aunque la escritura
estaba hecha. Lo que haya que releer se hace después de confirmar.
