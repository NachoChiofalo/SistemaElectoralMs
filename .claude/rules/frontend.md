---
paths:
  - "public/**"
---

# Frontend: convenciones de `public/`

No es un `public/CLAUDE.md` porque todo lo que está en `public/` se sirve por web.
Explicación: [docs/tecnico/frontend.md](../../docs/tecnico/frontend.md). Reglas de negocio:
[02-reglas](../../docs/claude-context/02-reglas.md). La API se consume en `/api/*` con
`window.location.origin`.

## No se rompen

- **Ningún color fuera del design system.** Nada de `#hex` ni `white` en css, html o js (tampoco en
  estilos inline): todo sale de un token `--ds-*`. Es lo que hace posible el modo oscuro. Hay test.
- **Ningún dato de usuario entra a una plantilla sin `escaparHtml`** (`src/lib/escapar.js`). Lo que va
  por `textContent` o `setAttribute` no se escapa. Hay test.
- **Sin pedidos a terceros.** Ningún CDN. Hay test.
- **Después de tocar `public/`, `npm run build:assets`** y versionar su salida. Hay test.
- **Sin `onclick=` ni `style="display:none"`:** delegación con `data-action` y atributo `hidden`.
- **Sin partidos escritos:** las opciones salen de `window.opcionesPoliticas`; color con clase `op-N`.

## El frontend se mide
[docs/tecnico/diseno.md](../../docs/tecnico/diseno.md) es la dirección visual y los tests la sostienen:
sostienen; una regla de estas no se discute con una captura, se rompe con un test que falla:
- *Contraste*: texto y texto-sobre-relleno cumplen 4,5:1 en los dos temas
  (`test/design-tokens.test.js` lee los valores reales del CSS). Un token que se aclara un
  poco rompe todas las pantallas a la vez y ningún otro test lo ve.
- *Nunca `transition: all`*: se listan las propiedades que cambian. El test lo impide.
- *Foco*: nunca `outline: none` sin reemplazo; el anillo es `--ds-shadow-focus` (sólido).
- *Sin scroll horizontal*: ni en móvil ni en escritorio. La navegación es una barra lateral
  (240 px, o 68 colapsada) y el contenido se corre por `--nav-ancho`; el lugar se reserva en CSS
  (`body:has(#navbar-container)`) y no cuando JS dibuja la barra, o la página salta al cargar.
- *Una pantalla es igual a las demás*: contenedor `main#contenido` (1440 px), cabecera con
  `h1` + subtítulo + acciones, encabezado de tabla y botones salen de `design-system.css`
  (sección "Pantalla"). Una hoja de pantalla no define su ancho, su título ni su botón.
- *Atajo y densidad*: Ctrl/Cmd+K abre la paleta de comandos (destinos con sus permisos y acciones) y la vista compacta se guarda como `data-densidad`. Ambos viven en la barra lateral y se verifican en `verificar-componentes.js`. Un destino nuevo se agrega solo en `NAV_ITEMS`: la paleta lo toma de ahí.
- *El tema de entrada es el oscuro*; "Sistema" es una elección guardada, no la ausencia de
  elección (`tema.js`). El claro es el espejo del oscuro y se mide igual.
- *Teclado en lo que dibuja*: gráficos (`microchart.js`) y mapa tienen un solo tope de
  tabulación y flechas; el calendario de fiscales trae su tabla. Lo miden
  `scripts/verificar-componentes.js` y `scripts/verificar-mapa.js`.
- *Todo control tiene nombre accesible y se opera con teclado*; todo lo asíncrono tiene
  estado cargando, vacío y error visibles (el toast es sólo para lo transitorio).
- *Un patrón, un componente*: botón, campo, diálogo, aviso, tabla, pestañas y paginación
  salen de `design-system.css` y `public/src/lib/`; no se redefinen por pantalla.

## Límites conocidos
- La CSP ya no permite `unsafe-inline` en scripts; en estilos sí.
- La tabla del padrón no tiene encabezado fijo: se probó y se revirtió (ítem 006).
- El listado pagina con `OFFSET`; pasar a keyset cambia el contrato (ítem 009).
- Una página no puede cargar dos hojas que definan la misma clase base.
