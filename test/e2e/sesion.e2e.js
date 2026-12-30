/**
 * E2E-03 (ACC-19) y E2E-09 (ACC-41, 401): segunda sesion y sesion vencida con el panel abierto.
 *
 * Reglas: R-04, docs/funcional/acceso.md (una sesion por cuenta, cierre por inactividad, renovacion con
 * refresh de un solo uso) y plan-testing E2E-09 ("Vuelve a login sin guardar a ciegas").
 */
const { src, prepararEntorno, abrirFicha, aviso, guardarFicha, hasta, dormir } = require('./ayuda');

const entorno = prepararEntorno('sesion');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

describe('sesion en el navegador', { timeout: 180_000 }, () => {
  before(() => entorno.iniciar());
  after(() => entorno.cerrar());

  const { nuevoUsuario, abrir, ficha, pedir, login } = entorno;

  async function panelConTexto(usuario, dni) {
    const nav = await abrir(usuario, null);
    await abrirFicha(nav.pagina, entorno.estado.url, dni);
    await nav.pagina.locator('#panel-observacion').fill('escrito con la sesión por caer');
    await nav.pagina.locator('input[name="esNuevoVotante"]').check();
    return nav;
  }

  async function enLogin(pagina) {
    await pagina.locator('#loginForm').waitFor();
    assert.equal(await pagina.evaluate(() => window.localStorage.getItem('authToken')), null, 'no queda token guardado');
    assert.equal(await pagina.locator('tr[data-dni]').count(), 0, 'no queda padron en pantalla');
  }

  /** El cierre por inactividad real: la base dice que hace 31 minutos que no hay actividad. */
  async function vencer(usuario) {
    const { estado } = entorno;
    await estado.db.query("UPDATE active_sessions SET last_activity = CURRENT_TIMESTAMP - INTERVAL '31 minutes' WHERE user_id = $1", [usuario.id]);
    src('core/security/sessions').invalidarUsuario(usuario.id); // vacia la cache en memoria
  }

  it('E2E-09 / ACC-41: sesion vencida por inactividad con el panel abierto: a login y sin guardar', async () => {
    const dni = '90000004';
    const enc = await nuevoUsuario('encargado_relevamiento');
    const nav = await panelConTexto(enc, dni);
    await vencer(enc);
    await guardarFicha(nav.pagina);
    await enLogin(nav.pagina);
    assert.ok(nav.respuestas.some((r) => r.metodo === 'PUT' && r.status === 401));
    assert.equal(await ficha(dni), null, 'nada guardado');
  });

  it('E2E-09 (401 al abrir): con la sesion vencida, entrar a una pantalla lleva a login', async () => {
    const enc = await nuevoUsuario('encargado_relevamiento');
    const nav = await abrir(enc);
    await nav.pagina.locator('tr[data-dni]').first().waitFor();
    await vencer(enc);
    await nav.pagina.reload();
    await enLogin(nav.pagina);
  });

  it('401 "Token expirado" con refresh valido: renueva una vez y guarda lo escrito', async () => {
    const dni = '90000009';
    const nav = await panelConTexto(await nuevoUsuario('encargado_relevamiento'), dni);
    let primero = true;
    await nav.pagina.route('**/api/padron/relevamientos/*', (r) => {
      if (r.request().method() === 'PUT' && primero) {
        primero = false;
        return r.fulfill({ status: 401, json: { success: false, message: 'Token expirado' } });
      }
      return r.continue();
    });
    await guardarFicha(nav.pagina);
    await aviso(nav.pagina, 'Ficha guardada').waitFor();
    assert.equal((await ficha(dni)).observacion, 'escrito con la sesión por caer');
    assert.equal(nav.respuestas.filter((r) => r.ruta === '/api/auth/refresh' && r.status === 200).length, 1);
    assert.equal(nav.respuestas.filter((r) => r.status === 409).length, 0);
  });

  it('E2E-03 / ACC-19: un segundo login cierra la primera sesion, que vuelve a login sin guardar', async () => {
    const dni = '90000014';
    const enc = await nuevoUsuario('encargado_relevamiento');
    const antes = await ficha(dni);
    const primera = await panelConTexto(enc, dni);
    await login(enc); // otro dispositivo
    await guardarFicha(primera.pagina);
    await enLogin(primera.pagina);
    assert.deepEqual(await ficha(dni), antes);
  });

  for (const [como, accion] of [
    ['al guardar', (nav) => guardarFicha(nav.pagina)],
    ['al recargar', (nav) => { nav.pagina.on('dialog', (d) => d.accept()); return nav.pagina.reload(); }],
  ]) {
    it(`E2E-03 / R-04: cuando la primera sesion se entera (${como}), la segunda sigue abierta`, {
      todo: 'QA-009: el logout automatico de la sesion reemplazada cierra la sesion nueva',
    }, async () => {
      const enc = await nuevoUsuario('encargado_relevamiento');
      const primera = await panelConTexto(enc, '90000019');
      const segunda = await login(enc);
      const yo = () => pedir('GET', '/api/auth/me', { token: segunda.accessToken });
      assert.equal((await yo()).status, 200);

      await accion(primera);
      await enLogin(primera.pagina);
      await hasta(() => primera.respuestas.some((r) => r.ruta === '/api/auth/logout'), { ms: 3000, que: 'el logout' }).catch(() => {});
      await dormir(300);
      assert.equal((await yo()).status, 200, 'la sesion nueva no se cierra');
    });
  }
});
