# Comicio, fiscales y listas

Hoy solo para el administrador. Comicio y fiscales comparten pantalla. Specs:
[015](../../specs/015-modulo-comicio/spec.md), [016](../../specs/016-fiscales-calendario/spec.md),
[017](../../specs/017-armado-listas/spec.md), [G1](../../specs/G1-comicio-fiscales-carreras/spec.md).

## Comicios y mesas ✅
- Comicio: nombre, tipo (provincial, municipal, nacional) y al menos una fuerza.
- Fuerza: nombre, sigla opcional, color 1–8, lista asociada opcional.
- Mesa: número positivo, único en el comicio. Rango de padrón opcional: dos DNI o ninguno, en orden
  apellido, nombre, DNI, sin superponerse (R-21).
- No se borra lo que tiene votos o fiscales (R-20).

## Votos y métricas ✅
- Por mesa: blancos, nulos y votos por cada fuerza del comicio, enteros no negativos. Cargar
  reemplaza lo anterior (P13).
- Métricas: por fuerza, blancos, nulos, emitidos, mesas con votos y participación (emitidos sobre
  votantes asignados a mesas).

## Fiscales ✅
- Fiscal: nombre obligatorio, DNI y teléfono opcionales; sin cuenta (R-23).
- Asignaciones por franja `HH:MM` (R-22); agenda del comicio a una hora dada.

## Listas ✅
Borradores: nombre, tipo, cantidad de lugares; de 1 a 60 candidatos con orden 1..N sin huecos,
notas de hasta 2000 caracteres y hasta 10 suplentes cada uno (orden 1..N).
