# Frontend

`public/` es JavaScript plano, sin framework, bundler ni compilación
([ADR 0005](../adr/0005-frontend-sin-framework.md)). Reglas obligatorias:
[`.claude/rules/frontend.md`](../../.claude/rules/frontend.md). Dirección visual:
[diseno](diseno.md). Marca: [identidad](identidad.md). Versión original de este texto, con las
mediciones del rediseño: [archivo](../archivo/FRONTEND.md).

## Pantallas

Navegación en una barra lateral (240 px, 68 colapsada), declarada en `NAV_ITEMS`.

| Pantalla | Qué responde |
|---|---|
| Inicio | Cuánto se lleva relevado y dónde falta |
| Padrón | Encontrar a una persona y registrar su preferencia |
| Resultados | Cómo se reparte y dónde falta |
| Mapa | Avance y opción líder por zona |
| Listas, Comicio | Armado de listas; mesas, votos y fiscales |
| Usuarios, Auditoría, Configuración | Administración |

- En el padrón la tabla sirve para encontrar y el panel lateral para cargar; la opción política
  queda en la tabla porque es la acción más frecuente.
- Resultados usa secciones apiladas y no pestañas; el corte por circuito va como tabla.

## Assets

- Sin terceros: iconos Lucide como máscaras CSS (el markup conserva los nombres de Font Awesome 5,
  equivalencia en `scripts/iconos-lucide.js`), Geist Sans y Geist Mono servidas localmente, gráficos
  en `lib/microchart.js` (SVG, expone `window.Chart`).
- `npm run build:assets` genera `icons.css`, `fonts.css`, woff2, el `?v=<hash>` y los `.br`/`.gz`.
  Su salida se versiona porque el Dockerfile copia `public/` tal cual.
- `core/estaticos.js`: estáticos con `?v=` se cachean un año; el HTML va con `no-cache`; no se
  comprime por pedido y se descarta un comprimido más viejo que su fuente. Editar un asset sin
  correr el build deja a los navegadores con la versión vieja: hay un test.

## Tokens con una razón no obvia

El acento es grafito porque azul, rojo, gris, verde y ámbar ya significan datos o estados. Por eso
existe `--ds-on-primary` aparte de `--ds-text-inverse` y cada color de opción trae su par de texto.
Los `--ds-gradient-*` son hoy colores planos.

## Tests

`test/assets.test.js` y `test/design-tokens.test.js` (sin base): iconos con dibujo, `?v=` correcto,
comprimidos frescos, sin CDN, sin colores sueltos, contraste. Manual, contra una base descartable:
`scripts/verificar-frontend.js`, `verificar-componentes.js`, `verificar-mapa.js`.
