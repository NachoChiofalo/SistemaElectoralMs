# Contexto para Claude

Resúmenes estables que describen **cómo es el sistema hoy**. La historia y los motivos van en
[../adr/](../adr/). Cada regla vive en un solo archivo; los demás la enlazan.

Marcas: ✅ confirmado en código, documento o historial · ⏳ sin confirmar (con su `P#` en
[05-pendientes](05-pendientes.md)).

| Archivo | Qué tiene | Carga |
|---|---|---|
| [01-proyecto](01-proyecto.md) | Qué es, para quién, módulos, roles, estado | **Siempre** |
| [02-reglas](02-reglas.md) | Reglas inviolables y reglas de negocio (`R-xx`) | **Siempre** |
| [03-glosario](03-glosario.md) | Términos del dominio | A demanda |
| [04-decisiones](04-decisiones.md) | Índice de decisiones y enlace a cada ADR | A demanda |
| [05-pendientes](05-pendientes.md) | Todo lo sin confirmar o sin resolver, con ID `P#` | A demanda |
| [06-api-y-datos](06-api-y-datos.md) | Endpoints, permisos, esquema y estados | A demanda |

Las reglas propias del backend están en [`src/CLAUDE.md`](../../src/CLAUDE.md) y las del frontend
en [`.claude/rules/frontend.md`](../../.claude/rules/frontend.md).
