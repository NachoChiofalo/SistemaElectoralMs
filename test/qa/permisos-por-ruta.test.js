/**
 * ACC-05, ACC-07, ACC-08, ACC-09: cada ruta exige su permiso o rol
 * (docs/claude-context/06-api-y-datos.md, Endpoints y Permisos).
 *
 * La aplicacion real, sin base: se sustituye solo la validacion de sesion (el token se
 * firma y se verifica de verdad) y el acceso a datos.
 */

const { src, escuchar, baseFalsa } = require('./ayuda');

process.env.RATE_LIMIT_ENABLED = 'false';
delete process.env.DATABASE_URL;

const test = require('node:test');
const assert = require('node:assert/strict');

const { crearApp } = src('core/app');
const modulos = src('modules');
const jwtHelper = src('core/security/jwt');
const sesiones = src('core/security/sessions');

const TODOS = [
  'dashboard.view', 'padron.view', 'padron.edit', 'padron.relevamiento', 'padron.export', 'resultados.view',
  'resultados.export', 'fiscales.view', 'fiscales.edit', 'comicio.view', 'comicio.edit', 'listas.view',
  'listas.edit', 'territorio.view', 'admin.users', 'admin.roles', 'admin.system',
];

async function armar(t) {
  const consultas = baseFalsa(t);
  t.mock.method(sesiones, 'validar', async (claims) => ({ ...claims }));
  const http = await escuchar(crearApp(modulos).app);
  t.after(http.cerrar);

  const como = (rol, permisos) => jwtHelper.firmar({ id: 1, username: 'qa', rol, permisos }).token;
  return { consultas, pedir: http.pedir, como };
}

/** Sin ese permiso (teniendo todos los demas) es 403; con solo ese permiso, pasa. */
async function exigePermiso(t, rutas) {
  const { consultas, pedir, como } = await armar(t);

  for (const [metodo, ruta, permiso] of rutas) {
    const sin = como('consultor', TODOS.filter((p) => p !== permiso));
    consultas.length = 0;
    const negado = await pedir(metodo, ruta, { token: sin });
    assert.equal(negado.status, 403, `${metodo} ${ruta} sin ${permiso}`);
    assert.deepEqual(consultas, [], `${metodo} ${ruta}: el 403 no debe tocar la base`);

    const con = await pedir(metodo, ruta, { token: como('consultor', [permiso]) });
    assert.ok(![401, 403].includes(con.status), `${metodo} ${ruta} con ${permiso} dio ${con.status}`);
  }
}

test('ACC-05: importar-csv exige padron.edit y cambios exige padron.view', async (t) => {
  await exigePermiso(t, [
    ['POST', '/api/padron/importar-csv', 'padron.edit'],
    ['GET', '/api/padron/cambios', 'padron.view'],
  ]);
});

const USUARIOS = [
  ['GET', '/api/users'], ['GET', '/api/users/roles'], ['POST', '/api/users'], ['PUT', '/api/users/2'],
  ['PATCH', '/api/users/2/status'], ['POST', '/api/users/2/reset-password'],
];

test('ACC-07: la gestion de usuarios es solo del administrador', async (t) => {
  const { consultas, pedir, como } = await armar(t);
  const noAdmin = [
    ['consultor', ['dashboard.view', 'resultados.view', 'resultados.export']],
    ['encargado_relevamiento', ['dashboard.view', 'padron.view', 'padron.edit', 'padron.relevamiento']],
    // El acceso es por rol: ni con todos los permisos se llega.
    ['encargado_relevamiento', TODOS],
  ];

  for (const [metodo, ruta] of USUARIOS) {
    for (const [rol, permisos] of noAdmin) {
      consultas.length = 0;
      const { status } = await pedir(metodo, ruta, { token: como(rol, permisos), body: metodo === 'GET' ? undefined : {} });
      assert.equal(status, 403, `${metodo} ${ruta} como ${rol}`);
      assert.deepEqual(consultas, [], `${metodo} ${ruta}: el 403 no debe tocar la base`);
    }

    const admin = await pedir(metodo, ruta, { token: como('administrador', TODOS), body: metodo === 'GET' ? undefined : {} });
    assert.ok(![401, 403].includes(admin.status), `${metodo} ${ruta} como administrador dio ${admin.status}`);
  }
});

test('ACC-08: cada ruta de comicio exige comicio.view o comicio.edit', async (t) => {
  const ver = ['/fuerzas', '', '/1', '/1/metricas', '/1/mesas/1/votos']
    .map((r) => ['GET', `/api/comicio${r}`, 'comicio.view']);
  const editar = [
    ['POST', '/fuerzas'], ['PUT', '/fuerzas/1'], ['DELETE', '/fuerzas/1'], ['POST', ''], ['PUT', '/1'],
    ['DELETE', '/1'], ['POST', '/1/mesas'], ['PUT', '/1/mesas/1'], ['DELETE', '/1/mesas/1'],
    ['PUT', '/1/mesas/1/votos'],
  ].map(([m, r]) => [m, `/api/comicio${r}`, 'comicio.edit']);

  await exigePermiso(t, [...ver, ...editar]);
});

test('ACC-09: cada ruta de fiscales exige fiscales.view o fiscales.edit', async (t) => {
  const ver = ['', '/1', '/mesas/1/asignaciones', '/comicio/1/agenda']
    .map((r) => ['GET', `/api/fiscales${r}`, 'fiscales.view']);
  const editar = [
    ['POST', ''], ['PUT', '/1'], ['DELETE', '/1'], ['POST', '/mesas/1/asignaciones'],
    ['PUT', '/asignaciones/1'], ['DELETE', '/asignaciones/1'],
  ].map(([m, r]) => [m, `/api/fiscales${r}`, 'fiscales.edit']);

  await exigePermiso(t, [...ver, ...editar]);
});
