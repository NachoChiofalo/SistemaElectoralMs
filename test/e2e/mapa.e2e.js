/**
 * E2E-06 (MAP-09): una zona bajo el umbral no muestra desglose, ni en pantalla ni en la respuesta.
 *
 * Reglas: R-15, R-17, docs/funcional/mapa.md (umbral 10, tambien por subgrupo; el panel de manzana
 * muestra su radio). Capas y padron sinteticos, sin red.
 */
const { prepararEntorno, hasta } = require('./ayuda');

const entorno = prepararEntorno('mapa');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { cargarTerritorio } = require('./territorio-sintetico');

const DESGLOSE = ['votos', 'porcentajes', 'lider', 'porSexo', 'porEdad', 'condiciones'];
const sinDesglose = (zona) => DESGLOSE.filter((k) => k in zona);

describe('mapa: umbral de privacidad en el navegador', { timeout: 120_000 }, () => {
  let admin;
  let chica; // manzana con 9 relevados (radio propio: tambien 9)
  let grande; // manzana con 15 relevados: 12 F y 3 M
  let nav;

  before(async () => {
    await entorno.iniciar({ semilla: false });
    const { db } = entorno.estado;
    await cargarTerritorio(db);
    const alta = (dni, sexo, altura) => db.query(
      `INSERT INTO padron.votantes (dni, anio_nac, apellido, nombre, domicilio, sexo, circuito)
       VALUES ($1, 1980, $2, 'Persona', $3, $4, '1')`,
      [dni, `Mapa${dni.slice(-2)}`, `GRL PAZ ${altura}`, sexo],
    );
    const relevar = (dni) => db.query(
      "INSERT INTO padron.relevamientos (dni, opcion_politica) VALUES ($1, 'UCR')", [dni],
    );
    for (let i = 1; i <= 12; i += 1) { // 12 votantes, 9 relevados
      await alta(`910000${String(i).padStart(2, '0')}`, 'F', 111);
      if (i <= 9) await relevar(`910000${String(i).padStart(2, '0')}`);
    }
    for (let i = 1; i <= 15; i += 1) {
      await alta(`920000${String(i).padStart(2, '0')}`, i <= 12 ? 'F' : 'M', 251);
      await relevar(`920000${String(i).padStart(2, '0')}`);
    }
    admin = await entorno.nuevoUsuario('administrador');
    const { accessToken } = await entorno.login(admin);
    const r = await entorno.pedir('POST', '/api/territorio/reubicar', { token: accessToken });
    assert.equal(r.cuerpo.data.ubicados, 27, r.texto);
    const zonaDe = async (dni) => Number((await db.unaFila('SELECT manzana_id FROM territorio.ubicaciones WHERE dni = $1', [dni])).manzana_id);
    chica = await zonaDe('91000001');
    grande = await zonaDe('92000001');
    assert.notEqual(chica, grande);
    nav = await entorno.abrir(admin, '/mapa.html');
    await nav.pagina.locator('svg.mapa-svg').waitFor();
  });
  after(() => entorno.cerrar());

  async function elegir(id, tipo = 'manzana') {
    const { pagina } = nav;
    const espera = pagina.waitForResponse((r) => r.url().endsWith(`/api/territorio/zonas/${tipo}/${id}`));
    await pagina.locator(`#mapa-lienzo path[data-interactiva][data-tipo="${tipo}"][data-id="${id}"]`).dispatchEvent('click');
    const respuesta = (await (await espera).json()).data;
    await pagina.locator('#mapa-panel h2').waitFor();
    return respuesta;
  }
  const panel = () => nav.pagina.locator('#mapa-panel');

  it('MAP-09: manzana con 9 relevados: ni la pantalla ni la respuesta traen desglose', async () => {
    const zona = await elegir(chica);
    assert.equal(zona.relevados, 9);
    assert.deepEqual(sinDesglose(zona), []);
    assert.deepEqual(sinDesglose(zona.barrio), [], 'el radio, con 9, tampoco');
    assert.match(await panel().innerText(), /Con menos de 10 relevados no se muestra el\s+desglose/);
    assert.equal(await panel().locator('.panel-opciones, .panel-tabla').count(), 0);
    assert.doesNotMatch(await panel().innerText(), /UCR/);

    await panel().locator('#mapa-tab-barrio').click();
    assert.match(await panel().innerText(), /Radio 1\.1/);
    assert.equal(await panel().locator('.panel-opciones, .panel-tabla').count(), 0);
  });

  it('MAP-09: la respuesta de estadisticas (la que pinta el mapa) tampoco trae desglose de esa zona', async () => {
    const { token } = nav;
    const { data } = (await entorno.pedir('GET', '/api/territorio/estadisticas', { token })).cuerpo;
    const zona = data.manzanas.find((m) => m.id === chica);
    assert.deepEqual(sinDesglose(zona), []);
    assert.equal(zona.desglose_oculto, true);
    await nav.pagina.locator('[data-color="lider"]').click();
    const clase = (id) => nav.pagina.locator(`#mapa-lienzo path[data-interactiva][data-id="${id}"]`).getAttribute('class');
    assert.match(await clase(chica), /mapa-n0/, 'por opcion lider, la zona chica queda sin color');
    assert.match(await clase(grande), /op-relleno/);
    await nav.pagina.locator('[data-color="avance"]').click();
  });

  it('MAP-09 / MAP-08: zona sobre el umbral muestra desglose, pero no el del subgrupo chico', async () => {
    const zona = await elegir(grande);
    assert.equal(zona.relevados, 15);
    assert.equal(zona.votos.UCR, 15);
    const masculino = zona.porSexo.find((f) => f.sexo === 'M');
    assert.equal(masculino.desglose_oculto, true);
    assert.deepEqual(sinDesglose(masculino), []);
    assert.equal(await panel().locator('.panel-opciones').count(), 1);
    const fila = panel().locator('.panel-tabla tr', { has: nav.pagina.locator('th', { hasText: 'Masculino' }) });
    assert.match(await fila.innerText(), /menos de 10 relevados/);
  });

  it('MAP-10 / R-17: la lista de votantes de la manzana no muestra la opcion politica', async () => {
    await elegir(grande);
    const espera = nav.pagina.waitForResponse((r) => r.url().includes(`/manzanas/${grande}/votantes`));
    await panel().locator('#mapa-tab-votantes').click();
    const respuesta = await espera;
    assert.doesNotMatch(await respuesta.text(), /opcion|UCR/i);
    await panel().getByText('Mapa01').first().waitFor();
    assert.doesNotMatch(await panel().innerText(), /UCR|PJ|Indeciso/);
  });

  it('MAP-07 en pantalla: con el decimo relevado la zona pasa a mostrar desglose', async () => {
    const version = 0;
    const r = await entorno.pedir('PUT', '/api/padron/relevamientos/91000010', { token: nav.token, body: { opcionPolitica: 'PJ', version } });
    assert.equal(r.status, 200, r.texto);
    let zona;
    await hasta(async () => {
      await nav.pagina.reload();
      await nav.pagina.locator('svg.mapa-svg').waitFor();
      zona = await elegir(chica);
      return zona.relevados === 10;
    }, { ms: 5000, que: 'que el mapa refleje el relevamiento' });
    assert.equal(zona.desglose_oculto, false);
    assert.equal(await panel().locator('.panel-opciones').count(), 1);
  });
});
