/**
 * E2E-04 (ACC-12, ACC-14, MAP-05): menu y URL directas por rol; botones de exportar.
 *
 * Reglas: tabla de permisos de docs/claude-context/06-api-y-datos.md, docs/funcional/acceso.md y
 * resultados.md, R-14, plan-testing E2E-04 ("Solo ven lo permitido").
 *
 * La regla no dice si ante una URL prohibida hay que redirigir o mostrar un aviso: se comprueba que no
 * se vea ni se reciba ningun dato de esa seccion.
 */
const fs = require('node:fs');
const { prepararEntorno } = require('./ayuda');

const entorno = prepararEntorno('permisos');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const MENU = {
  administrador: ['Inicio', 'Padrón', 'Resultados', 'Mapa', 'Listas', 'Comicio', 'Usuarios', 'Auditoría', 'Configuración'],
  encargado_relevamiento: ['Inicio', 'Padrón'],
  consultor: ['Inicio', 'Resultados'],
};

// pagina -> prefijos de API cuyos datos solo puede recibir quien tiene permiso
const PROHIBIDAS = {
  encargado_relevamiento: ['resultados', 'mapa', 'listas', 'comicio', 'usuarios', 'auditoria', 'configuracion'],
  consultor: ['index', 'mapa', 'listas', 'comicio', 'usuarios', 'auditoria', 'configuracion'],
};
const DATOS = {
  index: /^\/api\/padron\/(votantes|relevamientos|detalle-votante|estadisticas$|cambios|filtros)/,
  resultados: /^\/api\/padron\/resultados\//,
  mapa: /^\/api\/territorio\//,
  listas: /^\/api\/listas/,
  comicio: /^\/api\/(comicio|fiscales)/,
  usuarios: /^\/api\/users(\/roles)?\/?$/,
  auditoria: /^\/api\/padron\/auditoria/,
  configuracion: null,
};

describe('permisos en el navegador', { timeout: 180_000 }, () => {
  before(() => entorno.iniciar());
  after(() => entorno.cerrar());

  const { nuevoUsuario, abrir } = entorno;

  async function menu(rol) {
    const { pagina } = await abrir(await nuevoUsuario(rol), '/dashboard.html');
    await pagina.locator('.navbar-nav a.nav-item').first().waitFor();
    await pagina.waitForLoadState('networkidle');
    return pagina.locator('.navbar-nav a.nav-item .nav-text').allTextContents();
  }

  it('el administrador ve todo el menu (control de los demas)', async () => {
    assert.deepEqual(await menu('administrador'), MENU.administrador);
  });

  for (const rol of ['encargado_relevamiento', 'consultor']) {
    it(`ACC-12: ${rol} no ve en el menu las secciones de administracion, eleccion ni mapa`, async () => {
      const items = await menu(rol);
      for (const prohibida of ['Mapa', 'Listas', 'Comicio', 'Usuarios', 'Auditoría', 'Configuración']) {
        assert.ok(!items.includes(prohibida), `${prohibida} no debe aparecer`);
      }
      for (const propia of MENU[rol]) assert.ok(items.includes(propia), `${propia} debe aparecer`);
    });

    it(`ACC-12: el menu de ${rol} es exactamente lo que su rol permite`, {
      todo: 'QA-010: Padron y Resultados se muestran sin mirar el permiso',
    }, async () => {
      assert.deepEqual(await menu(rol), MENU[rol]);
    });

    for (const seccion of PROHIBIDAS[rol]) {
      it(`ACC-12: ${rol} entra por URL a ${seccion}.html y no recibe ni ve sus datos`, async () => {
        const nav = await abrir(await nuevoUsuario(rol), null);
        nav.pagina.on('dialog', (d) => d.accept());
        await nav.pagina.goto(`${entorno.estado.url}/${seccion}.html`);
        await nav.pagina.waitForLoadState('networkidle');
        await nav.pagina.waitForTimeout(500);
        const recibidos = nav.respuestas.filter((r) => DATOS[seccion]?.test(r.ruta) && r.status < 300);
        assert.deepEqual(recibidos, []);
        const final = new URL(nav.pagina.url()).pathname;
        if (final === `/${seccion}.html`) {
          assert.match(await nav.pagina.locator('main, body').first().innerText(),
            /Acceso denegado|Sin acceso|No tenés permisos|no tiene permiso/i, 'si no redirige, lo dice');
          assert.equal(await nav.pagina.locator('tbody tr, .stat-card, .stat-number').count(), 0, 'sin datos dibujados');
        } else {
          assert.equal(final, '/dashboard.html');
        }
      });
    }
  }

  it('ACC-14: el administrador ve los botones de exportar y descarga el CSV (R-14)', async () => {
    const { pagina } = await abrir(await nuevoUsuario('administrador'));
    await pagina.locator('tr[data-dni]').first().waitFor();
    for (const [boton, minimo] of [['#btn-exportar-padron', 400], ['#btn-exportar', 300]]) {
      assert.equal(await pagina.locator(boton).isVisible(), true);
      const [descarga] = await Promise.all([pagina.waitForEvent('download'), pagina.locator(boton).press('Enter')]);
      assert.match(descarga.suggestedFilename(), /\.csv$/);
      const filas = fs.readFileSync(await descarga.path(), 'utf8').trim().split('\n');
      assert.ok(filas.length > minimo, `${boton}: ${filas.length} lineas`);
    }
  });

  it('ACC-14: el encargado no ve botones de exportar', async () => {
    const { pagina } = await abrir(await nuevoUsuario('encargado_relevamiento'));
    await pagina.locator('tr[data-dni]').first().waitFor();
    assert.equal(await pagina.locator('#btn-nuevo-votante').isVisible(), true, 'la cabecera esta dibujada');
    assert.equal(await pagina.locator('#btn-exportar').isVisible(), false);
    assert.equal(await pagina.locator('#btn-exportar-padron').isVisible(), false);
    assert.equal(await pagina.getByRole('button', { name: /exportar/i }).count(), 0);
  });
});
