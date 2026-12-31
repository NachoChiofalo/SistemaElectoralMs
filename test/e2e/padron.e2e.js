/**
 * E2E-01 (PAD-32) y E2E-02 (PAD-22, PAD-23, PAD-24, PAD-27): carga de relevamientos y dos personas
 * sobre la misma ficha.
 *
 * Reglas: R-11, R-12, docs/funcional/multiusuario.md y padron.md, specs/026.
 */
const { prepararEntorno, abrirFicha, filtrarPorDni, radio, marcado, aviso, guardarFicha, hasta, dormir } = require('./ayuda');

const entorno = prepararEntorno('padron');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

describe('padron en el navegador', { timeout: 180_000 }, () => {
  before(() => entorno.iniciar());
  after(() => entorno.cerrar());

  const { nuevoUsuario, abrir, ficha, pedir, login } = entorno;
  const conflictos = (nav) => nav.respuestas.filter((r) => r.status === 409);

  /** La otra persona, por HTTP, con la version vigente. */
  async function otraEscribe(token, dni, campos) {
    const version = (await ficha(dni))?.version ?? 0;
    const res = await pedir('PUT', `/api/padron/relevamientos/${dni}`, { token, body: { ...campos, version } });
    assert.equal(res.status, 200, res.texto);
  }

  it('E2E-01 / PAD-32: buscar, marcar opcion, cargar telefono y observacion, recargar', async () => {
    const dni = '90000004'; // sin relevamiento en la semilla
    assert.equal(await ficha(dni), null);
    const enc = await nuevoUsuario('encargado_relevamiento');
    const nav = await abrir(enc);
    const { pagina } = nav;

    await filtrarPorDni(pagina, dni);
    await radio(pagina, dni, 'UCR').click();
    await aviso(pagina, 'Relevamiento actualizado').first().waitFor();

    await pagina.locator(`.btn-abrir-panel[data-dni="${dni}"]`).click();
    await pagina.locator('#panel-telefono').fill('3442-400004');
    await pagina.locator('#panel-observacion').fill('Vuelve el sábado <b>temprano</b>');
    await guardarFicha(pagina);
    await aviso(pagina, 'Ficha guardada').waitFor();

    await pagina.reload();
    await filtrarPorDni(pagina, dni);
    assert.equal(await marcado(pagina, dni, 'UCR'), true, 'la opcion sigue marcada');
    await pagina.locator(`.btn-abrir-panel[data-dni="${dni}"]`).click();
    assert.equal(await pagina.locator('#panel-telefono').inputValue(), '3442-400004');
    assert.equal(await pagina.locator('#panel-observacion').inputValue(), 'Vuelve el sábado <b>temprano</b>');

    const f = await ficha(dni);
    assert.deepEqual([f.opcion_politica, f.telefono, f.observacion], ['UCR', '3442-400004', 'Vuelve el sábado <b>temprano</b>']);
    assert.equal(f.actualizado_por, enc.id);
    assert.deepEqual(conflictos(nav), []);
    assert.deepEqual(nav.errores, []);
  });

  it('030: la paginacion no pide paginas fuera de rango ni la que ya esta', async () => {
    const { pagina, errores } = await abrir(await nuevoUsuario('encargado_relevamiento'));
    const pedidas = [];
    pagina.on('request', (r) => {
      const u = new URL(r.url());
      if (u.pathname === '/api/padron/votantes') pedidas.push(u.searchParams.get('pagina'));
    });
    const nav = pagina.locator('nav.paginacion');
    await nav.waitFor();
    pedidas.length = 0;

    // El clic en el icono de un boton deshabilitado, y los limites.
    await nav.getByLabel('Página anterior').locator('i').dispatchEvent('click');
    await nav.getByLabel('Página 1', { exact: true }).click();
    assert.deepEqual(pedidas, []);

    await nav.getByLabel('Página siguiente').dblclick();
    await nav.locator('[aria-current="page"][data-pagina="2"]').waitFor();
    assert.equal(pedidas[0], '2');
    assert.equal(new Set(pedidas).size, pedidas.length, `sin repetidos: ${pedidas}`);
    assert.deepEqual(errores, []);
  });

  it('PAD-30: las condiciones se guardan juntas, persisten y se pueden limpiar', async () => {
    const dni = '90000009';
    const nav = await abrir(await nuevoUsuario('encargado_relevamiento'), null);
    const { pagina } = nav;
    for (const valor of [true, false]) {
      await abrirFicha(pagina, entorno.estado.url, dni);
      await pagina.locator('input[name="esNuevoVotante"]').setChecked(valor);
      await pagina.locator('input[name="recibeAyudaSocial"]').setChecked(valor);
      await guardarFicha(pagina);
      await aviso(pagina, 'Ficha guardada').first().waitFor();
      await abrirFicha(pagina, entorno.estado.url, dni);
      assert.equal(await pagina.locator('input[name="esNuevoVotante"]').isChecked(), valor);
      assert.equal(await pagina.locator('input[name="recibeAyudaSocial"]').isChecked(), valor);
      const f = await ficha(dni);
      assert.deepEqual([f.es_nuevo_votante, f.recibe_ayuda_social], [valor, valor]);
    }
  });

  /** A abre la ficha, B guarda, A guarda: queda el conflicto en pantalla. */
  async function conflicto(dni, { loDeB, loDeA }) {
    const a = await nuevoUsuario('encargado_relevamiento', 'ana');
    const b = await nuevoUsuario('encargado_relevamiento', 'beto');
    const navA = await abrir(a, null);
    const sesionB = await login(b);
    await abrirFicha(navA.pagina, entorno.estado.url, dni);
    for (const [campo, valor] of Object.entries(loDeA)) await navA.pagina.locator(`#panel-${campo}`).fill(valor);
    await otraEscribe(sesionB.accessToken, dni, loDeB);
    await guardarFicha(navA.pagina);
    await navA.pagina.locator('.panel-conflicto').waitFor();
    return { a, b, navA };
  }

  it('E2E-02 / PAD-22: el segundo recibe el aviso, no pierde lo escrito y ve lo del servidor', async () => {
    const dni = '90000005';
    const { b, navA } = await conflicto(dni, {
      loDeB: { observacion: 'Lo que puso Beto' },
      loDeA: { observacion: 'Lo que escribió Ana' },
    });
    const { pagina } = navA;
    assert.equal(await pagina.locator('#panel-votante').count(), 1, 'el panel no se cierra');
    assert.equal(await pagina.locator('#panel-observacion').inputValue(), 'Lo que escribió Ana');
    const texto = await pagina.locator('.panel-conflicto').innerText();
    assert.match(texto, /Lo que puso Beto/);
    assert.ok(texto.includes(b.username), 'dice quién lo puso');
    assert.equal(await pagina.getByRole('button', { name: 'Guardar lo mío igual' }).count(), 1);
    assert.equal(await pagina.getByRole('button', { name: 'Quedarme con lo del servidor' }).count(), 1);
    await dormir(300);
    const f = await ficha(dni);
    assert.equal(f.observacion, 'Lo que puso Beto', 'nada se pisó ni se mezcló');
  });

  it('E2E-02 / PAD-22: "Guardar lo mío igual" entra con la version siguiente', async () => {
    const dni = '90000010';
    const { a, navA } = await conflicto(dni, {
      loDeB: { observacion: 'de Beto' },
      loDeA: { observacion: 'de Ana' },
    });
    const antes = (await ficha(dni)).version;
    await navA.pagina.getByRole('button', { name: 'Guardar lo mío igual' }).click();
    await aviso(navA.pagina, 'Ficha guardada').waitFor();
    const f = await ficha(dni);
    assert.equal(f.observacion, 'de Ana');
    assert.equal(f.version, antes + 1);
    assert.equal(f.actualizado_por, a.id);
    assert.equal(conflictos(navA).length, 1, 'un solo 409: el ajeno');
  });

  it('E2E-02 / PAD-22: "Quedarme con lo del servidor" muestra lo del otro y no escribe', async () => {
    const dni = '90000013';
    const { navA } = await conflicto(dni, {
      loDeB: { observacion: 'manda Beto' },
      loDeA: { observacion: 'lo de Ana' },
    });
    const antes = await ficha(dni);
    await navA.pagina.getByRole('button', { name: 'Quedarme con lo del servidor' }).click();
    await hasta(async () => (await navA.pagina.locator('#panel-observacion').inputValue().catch(() => '')) === 'manda Beto',
      { que: 'la ficha con lo del servidor' });
    assert.equal(await navA.pagina.locator('.panel-conflicto').count(), 0);
    assert.deepEqual(await ficha(dni), antes);
  });

  it('R-11: editar solo la observacion manda solo la observacion', async () => {
    const dni = '90000015';
    const nav = await abrir(await nuevoUsuario('encargado_relevamiento'), null);
    const cuerpos = [];
    nav.pagina.on('request', (r) => { if (r.method() === 'PUT') cuerpos.push(r.postDataJSON()); });
    await abrirFicha(nav.pagina, entorno.estado.url, dni);
    await nav.pagina.locator('#panel-observacion').fill('solo esto');
    await guardarFicha(nav.pagina);
    await aviso(nav.pagina, 'Ficha guardada').waitFor();
    assert.equal(cuerpos.length, 1);
    assert.deepEqual(Object.keys(cuerpos[0]).sort(), ['observacion', 'version']);
  });

  it('R-11 en el conflicto: "Guardar lo mío igual" no reescribe el telefono que cargo la otra persona', async () => {
    const dni = '90000018';
    const { navA } = await conflicto(dni, {
      loDeB: { telefono: '3442-999999' },
      loDeA: { observacion: 'Ana solo anota esto' },
    });
    await navA.pagina.getByRole('button', { name: 'Guardar lo mío igual' }).click();
    await aviso(navA.pagina, 'Ficha guardada').waitFor();
    const f = await ficha(dni);
    assert.equal(f.observacion, 'Ana solo anota esto');
    assert.equal(f.telefono, '3442-999999', 'quien carga un campo no reescribe los demás');
  });

  it('PAD-23: cambiar la opcion desde la tabla con un listado viejo avisa, recarga y no pisa', async () => {
    const dni = '90000006'; // con relevamiento
    const navA = await abrir(await nuevoUsuario('encargado_relevamiento', 'ana'));
    const b = await nuevoUsuario('encargado_relevamiento', 'beto');
    const sesionB = await login(b);
    await filtrarPorDni(navA.pagina, dni);
    const { version: versionListada, opcion_politica: actual } = await ficha(dni);
    const [deBeto, deAna] = ['PJ', 'UCR', 'Indeciso'].filter((c) => c !== actual);
    const cuerpos = [];
    navA.pagina.on('request', (r) => { if (r.method() === 'PUT') cuerpos.push(r.postDataJSON()); });
    await otraEscribe(sesionB.accessToken, dni, { opcionPolitica: deBeto });

    await radio(navA.pagina, dni, deAna).click();
    await aviso(navA.pagina, `${b.username} ya había marcado`).waitFor();
    await hasta(() => marcado(navA.pagina, dni, deBeto), { que: 'la fila recargada con lo del servidor' });
    assert.equal(cuerpos.length, 1);
    assert.deepEqual(cuerpos[0], { opcionPolitica: deAna, version: versionListada }, 'manda solo lo editado y la version del listado');
    assert.equal((await ficha(dni)).opcion_politica, deBeto);
  });

  it('PAD-27: un 409 contra una misma (otra pestaña) se explica como propio', async () => {
    const dni = '90000007';
    const enc = await nuevoUsuario('encargado_relevamiento');
    const nav = await abrir(enc);
    await filtrarPorDni(nav.pagina, dni);
    const actual = (await ficha(dni)).opcion_politica;
    const [enOtra, aca] = ['PJ', 'UCR', 'Indeciso'].filter((c) => c !== actual);
    await otraEscribe(nav.token, dni, { opcionPolitica: enOtra });
    await radio(nav.pagina, dni, aca).click();
    await aviso(nav.pagina, 'Ya habías guardado').waitFor();
    assert.equal(await aviso(nav.pagina, `${enc.username} ya había marcado`).count(), 0);
  });

  it('PAD-24 / S026: marcar, cambiar y volver a cambiar (tambien tras guardar la ficha) no produce 409', async () => {
    const dni = '90000008';
    const nav = await abrir(await nuevoUsuario('encargado_relevamiento'));
    const { pagina } = nav;
    let enVuelo = 0;
    let maximo = 0;
    await pagina.route('**/api/padron/relevamientos/*', async (ruta) => {
      if (ruta.request().method() !== 'PUT') return ruta.continue();
      enVuelo += 1;
      maximo = Math.max(maximo, enVuelo);
      const respuesta = await ruta.fetch();
      await dormir(400);
      enVuelo -= 1;
      return ruta.fulfill({ response: respuesta });
    });
    await filtrarPorDni(pagina, dni);
    const antes = (await ficha(dni)).version;
    const actual = (await ficha(dni)).opcion_politica;
    const [x, y] = ['PJ', 'UCR', 'Indeciso'].filter((c) => c !== actual);
    await radio(pagina, dni, x).click();
    await radio(pagina, dni, y).click();
    await radio(pagina, dni, x).click();
    await hasta(async () => (await ficha(dni)).version === antes + 3, { que: 'las tres escrituras' });
    await hasta(() => enVuelo === 0, { que: 'sin escrituras en vuelo' });

    await pagina.locator(`.btn-abrir-panel[data-dni="${dni}"]`).click();
    await pagina.locator('#panel-observacion').fill('después de la tabla');
    await guardarFicha(pagina);
    await aviso(pagina, 'Ficha guardada').waitFor();
    await radio(pagina, dni, y).click();
    await hasta(async () => (await ficha(dni)).opcion_politica === y, { que: 'el cambio posterior' });
    assert.equal(maximo, 1, 'nunca dos escrituras en vuelo sobre la misma fila');
    assert.deepEqual(conflictos(nav), []);
  });

  it('PAD-28: la fila que cambio otra persona se marca sin redibujarse; la propia no', async () => {
    const nav = await abrir(await nuevoUsuario('encargado_relevamiento', 'ana'));
    const sesionB = await login(await nuevoUsuario('encargado_relevamiento', 'beto'));
    const { pagina } = nav;
    await pagina.locator('tr[data-dni]').first().waitFor();
    const [ajena, propia] = await pagina.$$eval('tr[data-dni]', (f) => f.slice(0, 2).map((x) => x.dataset.dni));
    await pagina.evaluate(() => { document.querySelector('tr[data-dni]').dataset.marcaE2e = '1'; });
    await dormir(20);
    await otraEscribe(sesionB.accessToken, ajena, { observacion: 'ajena' });
    await otraEscribe(nav.token, propia, { observacion: 'propia' });
    await pagina.evaluate(() => window.padronComponent.revisarCambios()); // lo que corre cada 30 s
    assert.equal(await pagina.locator(`tr[data-dni="${ajena}"].fila-cambiada`).count(), 1);
    assert.equal(await pagina.locator(`tr[data-dni="${propia}"].fila-cambiada`).count(), 0);
    assert.equal(await pagina.locator('tr[data-marca-e2e]').count(), 1, 'la fila no se redibujó');
  });

  it('PAD-08 (409): un alta con DNI existente avisa en el formulario y no pisa', async () => {
    const nav = await abrir(await nuevoUsuario('encargado_relevamiento'));
    const { pagina } = nav;
    const original = await entorno.estado.db.unaFila("SELECT apellido, nombre FROM padron.votantes WHERE dni = '90000001'");
    await pagina.locator('tr[data-dni]').first().waitFor();
    await pagina.locator('#btn-nuevo-votante').click();
    await pagina.locator('#nuevo-dni').fill('90000001');
    await pagina.locator('#nuevo-apellido').fill('Impostor');
    await pagina.locator('#nuevo-nombre').fill('Ignacio');
    await pagina.locator('#nuevo-anio-nac').fill('1990');
    await pagina.locator('#btn-guardar-votante').click();
    await pagina.locator('#error-nuevo-votante').waitFor();
    assert.ok(nav.respuestas.some((r) => r.ruta === '/api/padron/votantes' && r.status === 409));
    assert.equal(await pagina.locator('#modal-nuevo-votante[open]').count(), 1);
    assert.equal(await pagina.locator('#nuevo-apellido').inputValue(), 'Impostor', 'lo escrito sigue');
    assert.deepEqual(await entorno.estado.db.unaFila("SELECT apellido, nombre FROM padron.votantes WHERE dni = '90000001'"), original);
  });
});
