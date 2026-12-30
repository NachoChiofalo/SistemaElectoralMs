# Sistema Electoral (ÁGORA)

Gestión del padrón electoral de una localidad. Monolito modular Node 20 + Express que sirve API y
frontend; PostgreSQL en Supabase. Se trabaja y responde en español.

@docs/claude-context/01-proyecto.md
@docs/claude-context/02-reglas.md

## Estructura

`src/core` infraestructura · `src/modules` módulos · `public` web-admin · `scripts` · `test` ·
`specs` · `docs`. Detalle en [stack](docs/tecnico/stack.md).

## Precedencia entre fuentes

1. Reglas inviolables ([02-reglas](docs/claude-context/02-reglas.md))
2. [docs/funcional/](docs/funcional/README.md)
3. [docs/adr/](docs/adr/)
4. [docs/claude-context/](docs/claude-context/README.md)
5. [specs/](specs/)

Si el código contradice un documento, no se asume nada: se anota en
[pendientes](docs/claude-context/05-pendientes.md) y decide una persona.

## Comandos

```bash
npm ci
npm test                 # sin base; los de PostgreSQL real se saltean sin DATABASE_URL_TEST
npm run build:assets     # después de tocar public/
node --test --test-concurrency=1 test/e2e/*.e2e.js   # E2E, ver test/e2e/README.md
npm run migrate:status
npm run migrate          # ⚠️ aplica sobre DATABASE_URL
npm run seed:usuarios
npm run dev              # http://localhost:8080
```

```bash
npm run snapshot -- --base http://localhost:8080   # contrato de la API; pide SNAPSHOT_USER y SNAPSHOT_PASS
npm run territorio:cargar -- ALCIRA                # muestra qué haría; con "si" al final, carga
npm run medir:geocodificacion                      # solo lectura
node scripts/verificar-frontend.js
node scripts/verificar-componentes.js --url=http://localhost:8080
node scripts/verificar-mapa.js --url=http://localhost:8080
```

**`migrate`, `seed`, `dev`, los de mapa y `verificar-*` solo contra una base descartable** (R-01). Los
`verificar-*` usan `VERIFICAR_USUARIO` / `VERIFICAR_CLAVE` y datos de
`scripts/datos-prueba-*`.

## Flujo de una historia

1. Leer la historia en el [plan](docs/gestion/plan-implementacion.md), sus reglas y sus ADR.
2. Plantear el plan y preguntar lo que esté ⏳ antes de implementar. Si no es trivial,
   [spec primero](docs/gestion/flujo-de-trabajo.md).
3. Rama `feature/<ID>-descripcion` desde la de integración; la de producción no se toca directo.
   ⏳ Hasta la historia 039 no hay `dev`: se parte de `refactor/monolito-modular`, que **despliega**
   lo que se le integra.
4. Implementar con sus tests.
5. En el **mismo PR**: comportamiento nuevo → funcional y contexto; decisión técnica → ADR y línea en
   decisiones; cambio de API o datos → su documento; convención de carpeta → su guía; supuesto sin
   confirmar → ⏳ y `P#`.
6. En el plan, marcar **solo la fila** de la historia. El resumen se actualiza en un PR aparte.
7. Antes de cada commit, `/actualizar-contexto`. Commit y PR llevan el ID; el PR dice qué se hizo,
   cómo probarlo y qué quedó afuera.

QA: `/qa-matriz`, `/qa-probar <alcance>`, `/qa-regresion`, `/qa-seguridad`.

## Reglas de trabajo

- No inventar reglas ni estados: lo sin confirmar va como ⏳ con un `P#`.
- Cada regla vive en un solo lugar; los demás la enlazan.
- Commits y PR sin atribución a Claude. Commit y push solo si se piden.
- El despliegue y sus precauciones: [despliegue](docs/tecnico/despliegue.md).

## Mapa de documentos

| Necesitás | Está en |
|---|---|
| Comportamiento esperado | [docs/funcional/](docs/funcional/README.md) |
| Glosario, decisiones, pendientes, API y datos | [docs/claude-context/](docs/claude-context/README.md) |
| Por qué se decidió algo | [docs/adr/](docs/adr/) |
| Backend / frontend | [src/CLAUDE.md](src/CLAUDE.md) · [.claude/rules/frontend.md](.claude/rules/frontend.md) |
| Stack, seguridad, despliegue, rendimiento, concurrencia | [docs/tecnico/](docs/tecnico/) |
| Avance e historias | [plan](docs/gestion/plan-implementacion.md) · [hallazgos](docs/qa/hallazgos.md) |
| Originales anteriores a esta reorganización | [docs/archivo/](docs/archivo/) |
