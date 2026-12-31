# Decisiones

Una línea por decisión; el contexto y las consecuencias están en el ADR.

| ADR | Decisión | Estado |
|---|---|---|
| [0001](../adr/0001-monolito-modular.md) | Monolito modular en lugar de microservicios | Vigente |
| [0002](../adr/0002-un-solo-pool.md) | Un solo pool de PostgreSQL, inyectado | Vigente |
| [0003](../adr/0003-sesion-en-memoria.md) | Sesión única con caché en el proceso | Vigente |
| [0004](../adr/0004-escritura-parcial-y-version.md) | Escritura parcial y concurrencia optimista | Vigente |
| [0005](../adr/0005-frontend-sin-framework.md) | Frontend sin framework, build ni terceros | Vigente |
| [0006](../adr/0006-una-instancia-por-cliente.md) | Una instancia aislada por cliente | Propuesta (P4) |
| [0007](../adr/0007-umbral-de-privacidad.md) | Umbral de privacidad en el servidor | Vigente |
| [0008](../adr/0008-migraciones-idempotentes-y-manuales.md) | Migraciones idempotentes y aplicadas a mano | Vigente (P3) |
| [0009](../adr/0009-auditoria-de-solo-insercion.md) | Auditoría de solo inserción en el motor | Vigente en código (P5) |
| [0010](../adr/0010-opciones-politicas-en-tabla.md) | Opciones políticas en tabla por instancia | Vigente en código (P5) |
| [0011](../adr/0011-permisos-desde-la-sesion.md) | Los permisos se leen con el estado de sesión | Vigente en código |

Lo descartado a propósito: microservicios (ADR 0001); framework y librería de UI (ADR 0005);
cambiar de Supabase (R-06); migrar los nombres de iconos de Font Awesome ([frontend](../tecnico/frontend.md)).

## Decisiones sin ADR (2026-10-07)

- Gestión de usuarios y roles, solo del administrador; no se delega por permiso.
- Exportar, solo del administrador. El teléfono se ve con `padron.view`.
- El usuario se compara sin distinguir mayúsculas; se conserva como se escribió.
- El email no es único hasta que una función lo use.
- El rango de una mesa sigue siendo dos DNI: corregir el apellido de un votante límite lo mueve.
- (2026-12-31) La inactividad impide renovar y un cambio de clave cierra la sesión
  ([acceso](../funcional/acceso.md)).
- (2026-12-31) Los registros del servidor no llevan DNI ni búsquedas, y `/health` solo dice si
  está en línea. Una cuenta inactiva se revela solo con la clave correcta.
- Riesgo aceptado: la aplicación usa el rol dueño de la base. Revisar si crece el equipo o los datos.

El relato original está en el [backlog archivado](../archivo/BACKLOG.md).
