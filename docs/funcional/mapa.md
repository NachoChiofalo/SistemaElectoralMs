# Mapa

Solo administrador. Spec: [018](../../specs/018-mapa-por-manzana/spec.md) (etapa 1).

## Ubicación ✅
- Cada votante se ubica en una manzana por su domicilio, al importar el padrón o con "Recalcular".
- Lo que no se puede ubicar queda con su motivo (R-16) y se muestra cuántos son y por qué.
- Un votante agregado después queda "sin calcular" hasta el próximo recálculo.

## Zonas ✅
- Dos niveles: manzana y radio censal (rótulo configurable, P12).
- Color por avance o por opción líder; con empate no hay líder.
- El panel de una manzana muestra también su radio: totales, avance, opción, sexo, edad y
  condiciones especiales.
- Lista de votantes de la manzana: nombre, domicilio y si fue relevado, sin opción política (R-17).

## Privacidad ✅
- Umbral por instancia, 10 por defecto (R-15). Se aplica a la zona y a cada subgrupo (sexo, edad,
  condición).
- Sin terceros y sin geometría en vivo (R-18).

## Fuera de la etapa 1
Manzanas visitadas, acceso de otros roles, asignación manual y alias de calles (ítem 024). Antes de
abrir a otros roles hay que resolver que restando zonas visibles se puede deducir una oculta.
