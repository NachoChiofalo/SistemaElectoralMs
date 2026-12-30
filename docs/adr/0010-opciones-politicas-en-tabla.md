# 0010 — Opciones políticas en tabla por instancia

**Estado:** aceptada en el código (2026-10-08, spec [021](../../specs/021-instancia-por-municipio/spec.md));
⏳ producción (P5).

## Contexto
Las opciones estaban escritas en un `CHECK`, el servicio, el SQL y la interfaz: otra localidad con
otros partidos no podía usar el sistema.

## Decisión
`padron.opciones_politicas`, leída con caché de 60 s. Resultados devuelve objetos `{ codigo: n }`; el
color es un índice 1–8 a un token.

## Consecuencias
El código de una opción no se renombra. Un test impide volver a escribir los literales. Quién edita
las opciones está en discusión (P9).
