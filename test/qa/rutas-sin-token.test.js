/**
 * ACC-01, ACC-03, MAP-01: toda ruta de datos exige token (R-03); solo login, logout,
 * refresh y /health son publicas (docs/claude-context/06-api-y-datos.md, Endpoints).
 *
 * Sin base: ningun pedido de estos deberia llegar a consultar nada.
 */

const { src, escuchar, baseFalsa } = require('./ayuda');

process.env.RATE_LIMIT_ENABLED = 'false';
delete process.env.DATABASE_URL;

const test = require('node:test');
const assert = require('node:assert/strict');

const { crearApp } = src('core/app');
const modulos = src('modules');

const padron = (r) => `/api/padron${r}`;

const PROTEGIDAS = [
  ...['/', '/estadisticas', '/1'].map((r) => ['GET', `/api/padron/auditoria${r === '/' ? '' : r}`]),

  ['POST', '/api/auth/verify'], ['GET', '/api/auth/me'],
  ['GET', '/api/users/profile'], ['PUT', '/api/users/profile'], ['POST', '/api/users/change-password'],
  ['GET', '/api/users/roles'], ['GET', '/api/users'], ['POST', '/api/users'],
  ['PUT', '/api/users/1'], ['PATCH', '/api/users/1/status'], ['POST', '/api/users/1/reset-password'],

  ...[
    '/votantes', '/votantes/1', '/relevamientos/1', '/cambios', '/estado', '/health', '/configuracion',
    '/opciones-politicas', '/filtros', '/estadisticas',
    '/resultados/estadisticas-avanzadas', '/resultados/por-sexo', '/resultados/por-rango-etario',
    '/resultados/por-circuito', '/resultados/condiciones-detalladas', '/resultados/por-familia',
    '/detalle-votante/1', '/condiciones-especiales', '/estadisticas-condiciones-especiales',
    '/exportar-relevamientos', '/exportar-padron',
  ].map((r) => ['GET', padron(r)]),
  ['POST', padron('/votantes')], ['PUT', padron('/relevamientos/1')],
  ['POST', padron('/opciones-politicas')], ['PATCH', padron('/opciones-politicas/X')],
  ['DELETE', padron('/opciones-politicas/X')], ['POST', padron('/detalle-votante')],
  ['DELETE', padron('/detalle-votante/1')], ['POST', padron('/importar-csv')],

  ['GET', '/api/listas'], ['GET', '/api/listas/1'], ['POST', '/api/listas'],
  ['PUT', '/api/listas/1'], ['DELETE', '/api/listas/1'],

  ['GET', '/api/comicio/fuerzas'], ['POST', '/api/comicio/fuerzas'],
  ['PUT', '/api/comicio/fuerzas/1'], ['DELETE', '/api/comicio/fuerzas/1'],
  ['GET', '/api/comicio'], ['GET', '/api/comicio/1'], ['POST', '/api/comicio'],
  ['PUT', '/api/comicio/1'], ['DELETE', '/api/comicio/1'], ['GET', '/api/comicio/1/metricas'],
  ['POST', '/api/comicio/1/mesas'], ['PUT', '/api/comicio/1/mesas/1'], ['DELETE', '/api/comicio/1/mesas/1'],
  ['GET', '/api/comicio/1/mesas/1/votos'], ['PUT', '/api/comicio/1/mesas/1/votos'],

  ['GET', '/api/fiscales'], ['GET', '/api/fiscales/1'], ['POST', '/api/fiscales'],
  ['PUT', '/api/fiscales/1'], ['DELETE', '/api/fiscales/1'],
  ['GET', '/api/fiscales/mesas/1/asignaciones'], ['POST', '/api/fiscales/mesas/1/asignaciones'],
  ['PUT', '/api/fiscales/asignaciones/1'], ['DELETE', '/api/fiscales/asignaciones/1'],
  ['GET', '/api/fiscales/comicio/1/agenda'],

  ['GET', '/api/territorio/geometria'], ['GET', '/api/territorio/estadisticas'],
  ['GET', '/api/territorio/zonas/manzana/1'], ['GET', '/api/territorio/manzanas/1/votantes'],
  ['GET', '/api/territorio/sin-ubicar'], ['POST', '/api/territorio/reubicar'],
];

const PUBLICAS = [['POST', '/api/auth/login'], ['POST', '/api/auth/logout'], ['POST', '/api/auth/refresh']];

/** Que ruta declarada en un router atiende este pedido (Express 4). */
function resolver(stack, metodo, ruta) {
  for (const capa of stack) {
    if (capa.route) {
      if (capa.route.methods[metodo] && capa.regexp.test(ruta)) return capa.route;
    } else if (capa.handle.stack) {
      const coincide = capa.regexp.exec(ruta);
      if (!coincide) continue;
      const hallada = resolver(capa.handle.stack, metodo, ruta.slice(coincide[0].length) || '/');
      if (hallada) return hallada;
    }
  }
  return null;
}

/** Todas las rutas declaradas dentro de los routers de modulo. */
function declaradas(stack) {
  return stack.flatMap((capa) => (capa.handle.stack
    ? capa.handle.stack.flatMap((c) => (c.route ? [c.route] : declaradas([c])))
    : []));
}

test('la lista de este archivo cubre todas las rutas de todos los modulos', () => {
  const { app } = crearApp(modulos);
  const usadas = new Set();

  for (const [metodo, ruta] of [...PROTEGIDAS, ...PUBLICAS]) {
    const hallada = resolver(app._router.stack.filter((c) => c.handle.stack), metodo.toLowerCase(), ruta);
    assert.ok(hallada, `${metodo} ${ruta} no corresponde a ninguna ruta`);
    usadas.add(hallada);
  }

  const sinListar = declaradas(app._router.stack).filter((r) => !usadas.has(r))
    .map((r) => `${Object.keys(r.methods).join(',')} ${r.path}`);
  assert.deepEqual(sinListar, [], 'ruta nueva: agregarla aca como protegida o publica');
});

test('ACC-01 y MAP-01: sin token, cada ruta de datos responde 401 (R-03)', async (t) => {
  const consultas = baseFalsa(t);
  const http = await escuchar(crearApp(modulos).app);
  t.after(http.cerrar);

  const mal = [];
  for (const [metodo, ruta] of PROTEGIDAS) {
    const { status } = await http.pedir(metodo, ruta);
    if (status !== 401) mal.push(`${metodo} ${ruta} -> ${status}`);
  }

  assert.deepEqual(mal, []);
  assert.deepEqual(consultas, [], 'sin token no se consulta la base');
  assert.equal(PROTEGIDAS.filter(([, r]) => r.startsWith('/api/territorio')).length, 6, 'las seis rutas del mapa');
});

test('ACC-03: login, refresh y /health se alcanzan sin sesion', async (t) => {
  baseFalsa(t);
  const db = src('core/db');
  t.mock.method(db, 'verificar', async () => 1);
  t.mock.method(db, 'estado', () => ({}));
  const http = await escuchar(crearApp(modulos).app);
  t.after(http.cerrar);

  // 400 = llego a validar el cuerpo, o sea que no pidio token.
  assert.equal((await http.pedir('POST', '/api/auth/login', { body: {} })).status, 400);
  assert.equal((await http.pedir('POST', '/api/auth/refresh', { body: {} })).status, 400);
  assert.equal((await http.pedir('GET', '/health')).status, 200);
});
