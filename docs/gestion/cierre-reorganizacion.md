# Cierre de la reorganización (2026-12-30)

Todo está en la rama `claude/fase0-analisis`, sin commit ni push. No se modificó código de producción.

## Mapa de migración

Comparado línea por línea contra `HEAD`: el contenido de los 12 documentos originales está en
[docs/archivo/](../archivo/) o en su nuevo lugar. Las únicas diferencias son textos de enlaces y
referencias que se actualizaron. Los documentos vigentes reorganizan ese contenido; esa reescritura
se revisó al cerrar cada fase, no de forma automática.

## Pendientes

[05-pendientes](../claude-context/05-pendientes.md) (P1 a P26) y las preguntas de la
[matriz](../qa/matriz.md#preguntas). Lo no verificado está en el
[informe](../qa/informes/2026-12-30.md#no-se-pudo-verificar). Sin hacer: tickets (falta elegir
Trello o Jira), los comandos `/qa-regresion`, `/qa-probar`, `/qa-seguridad` y
`/actualizar-contexto` no se ejecutaron como comandos.

## Archivos creados

- [.claude/agents/analista-escenarios.md](../../.claude/agents/analista-escenarios.md): Agente de escenarios y cobertura.
- [.claude/agents/auditor-seguridad.md](../../.claude/agents/auditor-seguridad.md): Agente de seguridad.
- [.claude/agents/tester-backend.md](../../.claude/agents/tester-backend.md): Agente de tests de servidor.
- [.claude/agents/tester-frontend.md](../../.claude/agents/tester-frontend.md): Agente de pruebas en navegador.
- [.claude/commands/actualizar-contexto.md](../../.claude/commands/actualizar-contexto.md): Actualiza documentos antes de un commit.
- [.claude/commands/qa-matriz.md](../../.claude/commands/qa-matriz.md): Matriz y cobertura.
- [.claude/commands/qa-probar.md](../../.claude/commands/qa-probar.md): Tests para un alcance.
- [.claude/commands/qa-regresion.md](../../.claude/commands/qa-regresion.md): Regresión completa.
- [.claude/commands/qa-seguridad.md](../../.claude/commands/qa-seguridad.md): Auditoría de seguridad.
- [.claude/hooks/limitar-escritura.mjs](../../.claude/hooks/limitar-escritura.mjs): Limita dónde escriben los agentes.
- [.claude/rules/frontend.md](../../.claude/rules/frontend.md): Convenciones del frontend, cargadas al tocar `public/`.
- [.claude/settings.json](../../.claude/settings.json): Deniega la lectura de secretos.
- [.github/pull_request_template.md](../../.github/pull_request_template.md): Plantilla de PR.
- [docs/adr/0001-monolito-modular.md](../adr/0001-monolito-modular.md): Decisión: Monolito modular.
- [docs/adr/0002-un-solo-pool.md](../adr/0002-un-solo-pool.md): Decisión: Un solo pool de PostgreSQL.
- [docs/adr/0003-sesion-en-memoria.md](../adr/0003-sesion-en-memoria.md): Decisión: Sesión única con caché en el proceso.
- [docs/adr/0004-escritura-parcial-y-version.md](../adr/0004-escritura-parcial-y-version.md): Decisión: Escritura parcial y concurrencia optimista.
- [docs/adr/0005-frontend-sin-framework.md](../adr/0005-frontend-sin-framework.md): Decisión: Frontend sin framework, build ni terceros.
- [docs/adr/0006-una-instancia-por-cliente.md](../adr/0006-una-instancia-por-cliente.md): Decisión: Una instancia aislada por cliente.
- [docs/adr/0007-umbral-de-privacidad.md](../adr/0007-umbral-de-privacidad.md): Decisión: Umbral de privacidad aplicado en el servidor.
- [docs/adr/0008-migraciones-idempotentes-y-manuales.md](../adr/0008-migraciones-idempotentes-y-manuales.md): Decisión: Migraciones idempotentes, aplicadas a mano.
- [docs/adr/0009-auditoria-de-solo-insercion.md](../adr/0009-auditoria-de-solo-insercion.md): Decisión: Auditoría de solo inserción en el motor.
- [docs/adr/0010-opciones-politicas-en-tabla.md](../adr/0010-opciones-politicas-en-tabla.md): Decisión: Opciones políticas en tabla por instancia.
- [docs/analisis-inicial.md](../analisis-inicial.md): Informe de la Fase 0.
- [docs/archivo/AGREGAR-MODULO.md](../archivo/AGREGAR-MODULO.md): Original conservado.
- [docs/archivo/BACKLOG-BACKEND.md](../archivo/BACKLOG-BACKEND.md): Original conservado.
- [docs/archivo/BACKLOG-DB.md](../archivo/BACKLOG-DB.md): Original conservado.
- [docs/archivo/BACKLOG-FRONTEND.md](../archivo/BACKLOG-FRONTEND.md): Original conservado.
- [docs/archivo/BACKLOG.md](../archivo/BACKLOG.md): Original conservado.
- [docs/archivo/CLAUDE-original.md](../archivo/CLAUDE-original.md): Original conservado.
- [docs/archivo/FRONTEND.md](../archivo/FRONTEND.md): Original conservado.
- [docs/archivo/IDENTIDAD.md](../archivo/IDENTIDAD.md): Original conservado.
- [docs/archivo/MULTIUSUARIO.md](../archivo/MULTIUSUARIO.md): Original conservado.
- [docs/archivo/README-original.md](../archivo/README-original.md): Original conservado.
- [docs/claude-context/01-proyecto.md](../claude-context/01-proyecto.md): Qué es el proyecto.
- [docs/claude-context/02-reglas.md](../claude-context/02-reglas.md): Reglas inviolables y de negocio.
- [docs/claude-context/03-glosario.md](../claude-context/03-glosario.md): Términos del dominio.
- [docs/claude-context/04-decisiones.md](../claude-context/04-decisiones.md): Índice de decisiones.
- [docs/claude-context/05-pendientes.md](../claude-context/05-pendientes.md): Lo que falta confirmar o decidir.
- [docs/claude-context/06-api-y-datos.md](../claude-context/06-api-y-datos.md): API, permisos y datos.
- [docs/claude-context/README.md](../claude-context/README.md): Índice del contexto.
- [docs/funcional/README.md](../funcional/README.md): Índice funcional.
- [docs/funcional/acceso.md](../funcional/acceso.md): Acceso, roles y auditoría.
- [docs/funcional/eleccion.md](../funcional/eleccion.md): Listas, comicio y fiscales.
- [docs/funcional/mapa.md](../funcional/mapa.md): Mapa.
- [docs/funcional/multiusuario.md](../funcional/multiusuario.md): Carga simultánea.
- [docs/funcional/padron.md](../funcional/padron.md): Padrón y relevamiento.
- [docs/funcional/resultados.md](../funcional/resultados.md): Resultados.
- [docs/gestion/flujo-de-trabajo.md](flujo-de-trabajo.md): Trabajo con specs (antes SDD).
- [docs/gestion/plan-implementacion.md](plan-implementacion.md): Historias y avance.
- [docs/gestion/plan-testing.md](plan-testing.md): Plan de testing y QA.
- [docs/qa/cobertura.md](../qa/cobertura.md): Qué test cubre cada escenario.
- [docs/qa/hallazgos.md](../qa/hallazgos.md): Hallazgos de revisión y de QA.
- [docs/qa/informes/2026-12-30.md](../qa/informes/2026-12-30.md): Resultado de esta verificación.
- [docs/qa/matriz.md](../qa/matriz.md): Escenarios y preguntas.
- [docs/tecnico/agregar-modulo.md](../tecnico/agregar-modulo.md): Cómo sumar un módulo.
- [docs/tecnico/concurrencia.md](../tecnico/concurrencia.md): Concurrencia.
- [docs/tecnico/despliegue.md](../tecnico/despliegue.md): Despliegue y precauciones.
- [docs/tecnico/diseno.md](../tecnico/diseno.md): Sistema de diseño (antes DESIGN).
- [docs/tecnico/frontend.md](../tecnico/frontend.md): Arquitectura del frontend.
- [docs/tecnico/identidad.md](../tecnico/identidad.md): Identidad visual.
- [docs/tecnico/rendimiento.md](../tecnico/rendimiento.md): Rendimiento.
- [docs/tecnico/seguridad.md](../tecnico/seguridad.md): Medidas de seguridad.
- [docs/tecnico/stack.md](../tecnico/stack.md): Tecnologías y estructura.
- [src/CLAUDE.md](../../src/CLAUDE.md): Convenciones del backend.
- [test/e2e/README.md](../../test/e2e/README.md): Cómo correr las E2E.
- [test/e2e/ayuda.js](../../test/e2e/ayuda.js): Apoyo de las pruebas en navegador.
- [test/e2e/comicio.e2e.js](../../test/e2e/comicio.e2e.js): Prueba en navegador.
- [test/e2e/importar.e2e.js](../../test/e2e/importar.e2e.js): Prueba en navegador.
- [test/e2e/mapa.e2e.js](../../test/e2e/mapa.e2e.js): Prueba en navegador.
- [test/e2e/padron.e2e.js](../../test/e2e/padron.e2e.js): Prueba en navegador.
- [test/e2e/permisos.e2e.js](../../test/e2e/permisos.e2e.js): Prueba en navegador.
- [test/e2e/red.e2e.js](../../test/e2e/red.e2e.js): Prueba en navegador.
- [test/e2e/sesion.e2e.js](../../test/e2e/sesion.e2e.js): Prueba en navegador.
- [test/e2e/territorio-sintetico.js](../../test/e2e/territorio-sintetico.js): Apoyo de las pruebas en navegador.
- [test/qa/ayuda.js](../../test/qa/ayuda.js): Apoyo de los tests de QA.
- [test/qa/login-limite.test.js](../../test/qa/login-limite.test.js): Tests de QA del servidor.
- [test/qa/permisos-por-ruta.test.js](../../test/qa/permisos-por-ruta.test.js): Tests de QA del servidor.
- [test/qa/relevamientos.test.js](../../test/qa/relevamientos.test.js): Tests de QA del servidor.
- [test/qa/rutas-sin-token.test.js](../../test/qa/rutas-sin-token.test.js): Tests de QA del servidor.
- [test/qa/sesion-y-usuarios.test.js](../../test/qa/sesion-y-usuarios.test.js): Tests de QA del servidor.
- cierre-reorganizacion.md: este documento.

## Archivos modificados

- [CLAUDE.md](../../CLAUDE.md): Guía principal: precedencia, comandos y flujo de una historia.
- [README.md](../../README.md): Presentación corta y mapa de documentos.
- [specs/012-multiusuario/spec.md](../../specs/012-multiusuario/spec.md): Estado o enlace actualizado.
- [specs/015-modulo-comicio/spec.md](../../specs/015-modulo-comicio/spec.md): Estado o enlace actualizado.
- [specs/016-fiscales-calendario/spec.md](../../specs/016-fiscales-calendario/spec.md): Estado o enlace actualizado.
- [specs/017-armado-listas/spec.md](../../specs/017-armado-listas/spec.md): Estado o enlace actualizado.
- [specs/018-mapa-por-manzana/plan.md](../../specs/018-mapa-por-manzana/plan.md): Estado o enlace actualizado.
- [specs/018-mapa-por-manzana/spec.md](../../specs/018-mapa-por-manzana/spec.md): Estado o enlace actualizado.
- [specs/018-mapa-por-manzana/tareas.md](../../specs/018-mapa-por-manzana/tareas.md): Estado o enlace actualizado.
- [specs/G6-auditoria-inmutable/spec.md](../../specs/G6-auditoria-inmutable/spec.md): Estado o enlace actualizado.

## Movidos a otra ruta

- `BACKLOG-BACKEND.md`
- `BACKLOG-DB.md`
- `BACKLOG-FRONTEND.md`
- `docs/AGREGAR-MODULO.md`
- `docs/BACKLOG.md`
- `docs/DESIGN.md`
- `docs/FRONTEND.md`
- `docs/IDENTIDAD.md`
- `docs/MULTIUSUARIO.md`
- `docs/SDD.md`
