# 0003 — Sesión única con caché en el proceso

**Estado:** aceptada. Registrada después; en el código desde 2026-09-10.

## Contexto
Cada pedido protegido hacía un salto HTTP y cuatro consultas, una de ellas una escritura.

## Decisión
`jwt.verify` en proceso, caché de sesión en memoria y `last_activity` diferido. Una sesión por
usuario.

## Consecuencias
Autenticar casi no toca la base. La caché local es exacta porque hay **una sola instancia**: con
más réplicas haría falta Redis (ítem 010). Dos dispositivos de una persona no conviven, y es
buscado: la cuenta es personal.
