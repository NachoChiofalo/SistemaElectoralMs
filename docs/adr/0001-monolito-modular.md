# 0001 — Monolito modular

**Estado:** aceptada. Registrada después; en el código desde 2026-09-10.

## Contexto
El sistema eran tres servicios (gateway, auth, padrón) más un contenedor para el frontend. Cada uno
con su runtime y sus pools: ocho instancias de `Database`, hasta 120 conexiones contra Supabase, y
un salto HTTP por pedido autenticado. El servidor es chico.

## Decisión
Un proceso Node sirve la API y el frontend. Módulos en `src/modules/` con el corte
`routes → service → repository`, registrados en orden; un módulo solo ve los servicios de los
anteriores. No se vuelve a microservicios.

## Consecuencias
Menos memoria y conexiones. El límite entre módulos es el punto por donde cortar si alguno tuviera
que escalar aparte. El orden del registro importa (también para prefijos solapados).
