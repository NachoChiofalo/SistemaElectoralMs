# 0006 — Una instancia aislada por cliente

**Estado:** propuesta (2026-10-08). La [spec 021](../../specs/021-instancia-por-municipio/spec.md)
está en borrador y tiene código de sus fases 2 a 4; decisiones D1–D7 abiertas (P4).

## Contexto
El sistema se vende por separado a cada partido para una localidad, con datos sensibles que no
pueden cruzarse.

## Decisión
Un servicio y una base por cliente, desde la misma rama e imagen. Sin `tenant_id`: con una base
compartida, olvidar un filtro es una fuga. La alternativa queda documentada en
[multitenancy](../../specs/021-instancia-por-municipio/alternativa-multitenancy/spec.md).

## Consecuencias
Más servicios y bases que pagar y operar; cada migración se repite. La spec la considera aceptable
hasta unos 8 o 10 clientes.
