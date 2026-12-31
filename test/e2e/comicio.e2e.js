/**
 * E2E-07 (ELE-32): mesa con rango, fiscal, votos, metricas y borrado, desde la pantalla.
 *
 * Reglas: R-20, R-21, R-22, docs/funcional/eleccion.md. Las pruebas son un recorrido: van en orden.
 */
const { prepararEntorno, aviso, hasta, dormir } = require('./ayuda');

const entorno = prepararEntorno('comicio');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

describe('comicio en el navegador', { timeout: 180_000 }, () => {
  let nav;
  let pagina;
  let orden; // DNIs en orden apellido, nombre, DNI

  before(async () => {
    await entorno.iniciar();
    orden = (await entorno.estado.db.filas('SELECT dni FROM padron.votantes ORDER BY apellido, nombre, dni LIMIT 30')).map((f) => f.dni);
    nav = await entorno.abrir(await entorno.nuevoUsuario('administrador'), '/comicio.html');
    pagina = nav.pagina;
    await pagina.locator('#btn-crear-comicio').waitFor();
  });
  after(() => entorno.cerrar());

  const db = () => entorno.estado.db;
  const cuantos = async (tabla) => (await db().unaFila(`SELECT COUNT(*)::int AS n FROM elecciones.${tabla}`)).n;
  const confirmarBorrado = () => pagina.locator('dialog[open]').getByRole('button', { name: 'Eliminar', exact: true }).click();
  const textoDe = async (selector) => {
    await pagina.locator(selector, { hasText: /\S/ }).waitFor();
    return pagina.locator(selector).innerText();
  };

  async function nuevaMesa(numero, desde, hasta_) {
    await pagina.locator('#btn-crear-mesa').click();
    await pagina.locator('#form-mesa-numero').fill(String(numero));
    await pagina.locator('#form-mesa-desde').fill(desde);
    await pagina.locator('#form-mesa-hasta').fill(hasta_);
    await pagina.locator('#btn-guardar-mesa').click();
  }
  const cerrarDialogo = async () => {
    await pagina.keyboard.press('Escape');
    await hasta(async () => (await pagina.locator('dialog[open]').count()) === 0, { que: 'el dialogo cerrado' });
  };

  it('crea un comicio con dos fuerzas', async () => {
    await pagina.locator('#btn-crear-comicio').click();
    await pagina.locator('#form-comicio-nombre').fill('Municipales E2E');
    await pagina.locator('#form-comicio-tipo').selectOption('municipal');
    for (const nombre of ['Fuerza Uno', 'Fuerza Dos']) {
      await pagina.locator('#btn-nueva-fuerza-desde-comicio').click();
      await pagina.locator('#form-fuerza-nombre').fill(nombre);
      await pagina.locator('#btn-guardar-fuerza').click();
      await pagina.locator('#form-comicio-fuerzas label', { hasText: nombre }).waitFor();
    }
    for (const casilla of await pagina.locator('#form-comicio-fuerzas input').all()) await casilla.check();
    await pagina.locator('#btn-guardar-comicio').click();
    await aviso(pagina, 'Comicio creado').waitFor();
    await pagina.getByRole('button', { name: 'Entrar al comicio Municipales E2E' }).click();
    await pagina.locator('#btn-crear-mesa').waitFor();
    assert.equal(await cuantos('comicio_fuerzas'), 2);
  });

  it('R-21: mesa con rango; la superpuesta se rechaza con aviso y la contigua entra', async () => {
    await nuevaMesa(1, orden[0], orden[9]);
    await aviso(pagina, 'Mesa creada: 10 votantes').waitFor();
    await nuevaMesa(2, orden[9], orden[19]); // comparte borde
    assert.match(await textoDe('#form-mesa-error'), /\S/);
    assert.ok(nav.respuestas.some((r) => r.metodo === 'POST' && r.ruta.endsWith('/mesas') && r.status === 409));
    assert.equal(await pagina.locator('#form-mesa-hasta').inputValue(), orden[19], 'lo escrito sigue');
    assert.equal(await cuantos('mesas'), 1);
    await pagina.locator('#form-mesa-desde').fill(orden[10]);
    await pagina.locator('#btn-guardar-mesa').click();
    await aviso(pagina, 'Mesa creada').last().waitFor();
    await hasta(async () => (await cuantos('mesas')) === 2, { que: 'dos mesas' });
  });

  it('ELE-04: numero de mesa repetido: 409 con aviso', async () => {
    await nuevaMesa(1, '', '');
    assert.match(await textoDe('#form-mesa-error'), /\S/);
    await cerrarDialogo();
    assert.equal(await cuantos('mesas'), 2);
  });

  it('R-22: asigna un fiscal; el segundo en horario cruzado se rechaza', async () => {
    await pagina.locator('#tab-fiscales').click();
    for (const nombre of ['Marta Fiscal', 'Julián Fiscal']) {
      await pagina.locator('#btn-crear-fiscal').click();
      await pagina.locator('#form-fiscal-nombre').fill(nombre);
      await pagina.locator('#btn-guardar-fiscal').click();
      await hasta(async () => (await pagina.locator('dialog[open]').count()) === 0, { que: 'fiscal guardado' });
    }
    await pagina.locator('#tab-mesas').click();
    await pagina.getByRole('button', { name: 'Fiscales de la mesa 1' }).click();
    const asignar = async (nombre, desde, hasta_) => {
      await pagina.locator('#form-asignacion-fiscal').selectOption({ label: nombre });
      await pagina.locator('#form-asignacion-desde').fill(desde);
      await pagina.locator('#form-asignacion-hasta').fill(hasta_);
      await pagina.locator('#btn-guardar-asignacion').click();
    };
    await asignar('Marta Fiscal', '08:00', '13:00');
    await aviso(pagina, 'Fiscal asignado').waitFor();
    await asignar('Julián Fiscal', '12:00', '14:00');
    assert.match(await textoDe('#form-asignacion-error'), /\S/);
    assert.equal(await cuantos('fiscal_asignaciones'), 1);
    await cerrarDialogo();
  });

  async function abrirVotos() {
    await pagina.getByRole('button', { name: 'Cargar votos de la mesa 1' }).click();
    await pagina.locator('#modal-votos[open]').waitFor();
    const fuerzas = pagina.locator('#form-votos-fuerzas input');
    await fuerzas.nth(0).fill('4');
    await fuerzas.nth(1).fill('2');
    await pagina.locator('#form-votos-blancos').fill('1');
    await pagina.locator('#form-votos-nulos').fill('1');
  }

  it('votos con error 500: avisa, conserva lo escrito y no guarda', async () => {
    const ruta = '**/mesas/*/votos';
    await pagina.route(ruta, (r) => (r.request().method() === 'PUT'
      ? r.fulfill({ status: 500, json: { success: false, message: 'Error interno del servidor' } })
      : r.continue()));
    await abrirVotos();
    await pagina.locator('#btn-guardar-votos').click();
    assert.match(await textoDe('#form-votos-error'), /\S/);
    assert.equal(await pagina.locator('#form-votos-fuerzas input').first().inputValue(), '4');
    assert.equal(await cuantos('votos_fuerza'), 0);
    await pagina.unroute(ruta);
  });

  it('carga votos y las metricas coinciden (8 emitidos sobre 20 asignados)', async () => {
    await pagina.locator('#btn-guardar-votos').click();
    await aviso(pagina, 'Votos guardados').waitFor();
    await pagina.locator('#tab-resultados').click();
    await pagina.locator('#resultados-metricas-container .metrica-card').first().waitFor();
    const metrica = (etiqueta) => pagina.locator('.metrica-card', { has: pagina.getByText(etiqueta, { exact: true }) }).locator('.metrica-valor').innerText();
    assert.equal(await metrica('Votos emitidos'), '8');
    assert.equal(await metrica('En blanco'), '1');
    assert.equal(await metrica('Nulos'), '1');
    assert.equal(await metrica('Mesas cargadas'), '1/2');
    assert.equal(await metrica('Votantes asignados'), '20');
    assert.match(await metrica('Participación'), /^40([.,]0+)?%$/);
    await pagina.locator('#tab-mesas').click();
  });

  it('FE-015: guardar votos no pide los fiscales; abrir la pestaña si, y muestra la franja', async () => {
    const pedidos = () => nav.respuestas.filter((r) => r.metodo === 'GET' && /\/mesas\/\d+\/asignaciones$/.test(r.ruta)).length;
    const antes = pedidos();
    await abrirVotos();
    const refresco = pagina.waitForResponse((r) => /\/api\/comicio\/\d+$/.test(new URL(r.url()).pathname));
    await pagina.locator('#btn-guardar-votos').click();
    await refresco;
    await dormir(500); // si los pidiera, saldrian apenas llega el comicio
    assert.equal(pedidos(), antes);

    await pagina.locator('#tab-fiscales').click();
    await pagina.locator('#calendario-comicio .calendario-bloque', { hasText: 'Marta Fiscal' }).waitFor();
    assert.equal(pedidos(), antes + 2, 'uno por mesa');
    await pagina.locator('#tab-mesas').click();
  });

  it('R-20: el aviso de confirmacion no promete borrar votos ni fiscales', async () => {
    await pagina.getByRole('button', { name: 'Eliminar la mesa 1' }).click();
    const texto = await pagina.locator('dialog[open]').innerText();
    await cerrarDialogo();
    assert.doesNotMatch(texto, /se borran/i);
  });

  it('R-20: no se borran la mesa con votos y fiscales ni el comicio; se avisa', async () => {
    await pagina.getByRole('button', { name: 'Eliminar la mesa 1' }).click();
    await confirmarBorrado();
    await aviso(pagina, 'No se pudo eliminar').waitFor();
    assert.equal(await cuantos('mesas'), 2);
    assert.equal(await cuantos('votos_fuerza'), 2);
    assert.equal(await cuantos('fiscal_asignaciones'), 1);

    await pagina.locator('#btn-volver-listado').click();
    await pagina.getByRole('button', { name: 'Eliminar comicio Municipales E2E' }).click();
    await confirmarBorrado();
    await aviso(pagina, 'No se pudo eliminar').last().waitFor();
    assert.equal(await cuantos('comicios'), 1);
  });

  it('una mesa sin votos ni fiscales si se borra', async () => {
    await pagina.getByRole('button', { name: 'Entrar al comicio Municipales E2E' }).click();
    await pagina.getByRole('button', { name: 'Eliminar la mesa 2' }).click();
    await confirmarBorrado();
    await aviso(pagina, 'Mesa eliminada').waitFor();
    assert.equal(await cuantos('mesas'), 1);
  });
});
