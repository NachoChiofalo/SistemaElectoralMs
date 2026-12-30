/**
 * E2E-08 (PAD-25, PAD-26): guardar sin conexion, con respuesta lenta y con errores del servidor.
 *
 * Esperado: "Aviso claro, sin datos perdidos ni 409 propio" (docs/gestion/plan-testing.md, E2E-08) y
 * specs/026 (relectura tras exceder el tiempo; nunca decir que se guardo sin saberlo).
 *
 * El limite de 10 s del cliente se baja en la pagina (window.apiService.timeout) para no esperar.
 */
const { prepararEntorno, abrirFicha, filtrarPorDni, radio, marcado, aviso, guardarFicha, hasta, dormir } = require('./ayuda');

const entorno = prepararEntorno('red');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const PUT = '**/api/padron/relevamientos/*';
const DETALLE = '**/api/padron/detalle-votante';
const solo = (metodo, accion) => (ruta) => (ruta.request().method() === metodo ? accion(ruta) : ruta.continue());

describe('fallas de red', { timeout: 180_000 }, () => {
  before(() => entorno.iniciar());
  after(() => entorno.cerrar());

  const { nuevoUsuario, abrir, ficha } = entorno;
  const conflictos = (nav) => nav.respuestas.filter((r) => r.status === 409);

  async function conFicha(dni, { timeout } = {}) {
    const nav = await abrir(await nuevoUsuario('encargado_relevamiento'), null);
    await abrirFicha(nav.pagina, entorno.estado.url, dni);
    if (timeout) await nav.pagina.evaluate((t) => { window.apiService.timeout = t; }, timeout);
    await nav.pagina.locator('#panel-telefono').fill('3442-111222');
    await nav.pagina.locator('#panel-observacion').fill('texto que no se puede perder');
    await nav.pagina.locator('input[name="esNuevoVotante"]').check();
    return nav;
  }

  const errorPanel = async (pagina) => {
    await pagina.locator('#panel-error', { hasText: /\S/ }).waitFor();
    return pagina.locator('#panel-error').innerText();
  };

  async function loEscritoSigue(pagina) {
    assert.equal(await pagina.locator('#panel-votante').count(), 1, 'el panel sigue abierto');
    assert.equal(await pagina.locator('#panel-telefono').inputValue(), '3442-111222');
    assert.equal(await pagina.locator('#panel-observacion').inputValue(), 'texto que no se puede perder');
    assert.equal(await pagina.locator('input[name="esNuevoVotante"]').isChecked(), true);
    assert.equal(await aviso(pagina, 'Ficha guardada').count(), 0);
  }

  async function reintentarYComprobar(nav, dni) {
    await guardarFicha(nav.pagina);
    await aviso(nav.pagina, 'Ficha guardada').waitFor();
    const f = await ficha(dni);
    assert.deepEqual([f.telefono, f.observacion, f.es_nuevo_votante], ['3442-111222', 'texto que no se puede perder', true]);
    assert.deepEqual(conflictos(nav), [], 'ningun 409 contra uno mismo');
  }

  it('PAD-26 sin conexion (ficha): avisa, conserva lo escrito y al volver guarda sin 409', async () => {
    const dni = '90000004';
    const nav = await conFicha(dni);
    await nav.contexto.setOffline(true);
    await guardarFicha(nav.pagina);
    assert.match(await errorPanel(nav.pagina), /No se pudo guardar/);
    await loEscritoSigue(nav.pagina);
    assert.equal(await ficha(dni), null);
    await nav.contexto.setOffline(false);
    await reintentarYComprobar(nav, dni);
  });

  it('PAD-26 respuesta 500 (ficha): avisa, conserva lo escrito y el reintento guarda sin 409', async () => {
    const dni = '90000009';
    const nav = await conFicha(dni);
    const antes = await ficha(dni);
    await nav.pagina.route(PUT, solo('PUT', (r) => r.fulfill({ status: 500, json: { success: false, message: 'Error interno del servidor' } })));
    await guardarFicha(nav.pagina);
    assert.match(await errorPanel(nav.pagina), /No se pudo guardar/);
    await loEscritoSigue(nav.pagina);
    assert.deepEqual(await ficha(dni), antes);
    await nav.pagina.unroute(PUT);
    await reintentarYComprobar(nav, dni);
  });

  for (const [nombre, preparar, restaurar] of [
    ['sin conexion', (nav) => nav.contexto.setOffline(true), (nav) => nav.contexto.setOffline(false)],
    ['500', (nav) => nav.pagina.route(PUT, solo('PUT', (r) => r.fulfill({ status: 500, json: { success: false, message: 'Error interno' } }))),
      (nav) => nav.pagina.unroute(PUT)],
  ]) {
    it(`PAD-26 ${nombre} (opcion desde la tabla): avisa, no finge que guardo y despues no hay 409`, async () => {
      const dni = nombre === '500' ? '90000016' : '90000011';
      const nav = await abrir(await nuevoUsuario('encargado_relevamiento'));
      await filtrarPorDni(nav.pagina, dni);
      const antes = await ficha(dni);
      const [nueva] = ['PJ', 'UCR', 'Indeciso'].filter((c) => c !== antes.opcion_politica);
      await preparar(nav);
      await radio(nav.pagina, dni, nueva).click();
      await aviso(nav.pagina, 'Error al actualizar relevamiento').waitFor();
      assert.equal(await aviso(nav.pagina, 'Relevamiento actualizado').count(), 0);
      assert.deepEqual(await ficha(dni), antes);
      // La pantalla no queda mostrando marcado lo que no se guardo.
      await hasta(async () => (await nav.pagina.locator(`tr[data-dni="${dni}"] input[value="${nueva}"]:checked`).count()) === 0,
        { que: 'que se revierta la marca' });
      await restaurar(nav);
      await nav.pagina.reload();
      await filtrarPorDni(nav.pagina, dni);
      await radio(nav.pagina, dni, nueva).click();
      await aviso(nav.pagina, 'Relevamiento actualizado').waitFor();
      assert.equal((await ficha(dni)).opcion_politica, nueva);
      assert.deepEqual(conflictos(nav), []);
    });
  }

  it('PAD-25: la respuesta se pasa del tiempo pero el servidor guardo: relee y lo informa guardado', async () => {
    const dni = '90000014';
    const nav = await conFicha(dni, { timeout: 1000 });
    await nav.pagina.route(PUT, solo('PUT', async (r) => {
      await r.fetch(); // llega al servidor
      await dormir(2500);
      await r.abort().catch(() => {});
    }));
    let relecturas = 0;
    nav.pagina.on('request', (r) => { if (r.method() === 'GET' && r.url().endsWith(`/relevamientos/${dni}`)) relecturas += 1; });
    await guardarFicha(nav.pagina);
    await aviso(nav.pagina, 'Ficha guardada').waitFor();
    assert.ok(relecturas >= 1, 'releyo la ficha');
    const f = await ficha(dni);
    assert.deepEqual([f.telefono, f.observacion, f.es_nuevo_votante], ['3442-111222', 'texto que no se puede perder', true]);
    assert.deepEqual(conflictos(nav), []);
  });

  it('PAD-25: el pedido no llego: relee, dice que no se guardo y conserva lo escrito', async () => {
    const dni = '90000019';
    const nav = await conFicha(dni, { timeout: 1000 });
    const antes = await ficha(dni);
    await nav.pagina.route(PUT, solo('PUT', async (r) => { await dormir(2500); await r.abort().catch(() => {}); }));
    await guardarFicha(nav.pagina);
    assert.match(await errorPanel(nav.pagina), /tardó demasiado/);
    await loEscritoSigue(nav.pagina);
    assert.deepEqual(await ficha(dni), antes);
    await nav.pagina.unroute(PUT);
    await reintentarYComprobar(nav, dni);
  });

  it('PAD-25: si la relectura tambien falla, dice que no pudo confirmar (nunca "guardado")', async () => {
    const dni = '90000024';
    const nav = await conFicha(dni, { timeout: 1000 });
    await nav.pagina.route(PUT, async (r) => { await dormir(2500); await r.abort().catch(() => {}); });
    await guardarFicha(nav.pagina);
    assert.match(await errorPanel(nav.pagina), /No se pudo confirmar/);
    await loEscritoSigue(nav.pagina);
  });

  it('PAD-24 respuesta lenta: dos clics en Guardar no chocan entre si', async () => {
    const dni = '90000021';
    const nav = await conFicha(dni);
    let puts = 0;
    await nav.pagina.route(PUT, solo('PUT', async (r) => { puts += 1; await dormir(1200); await r.continue(); }));
    // Con teclado: mientras guarda el botón ignora el puntero, pero Enter vuelve a dispararlo.
    await nav.pagina.locator('#panel-guardar').press('Enter');
    await nav.pagina.locator('#panel-guardar').press('Enter');
    await aviso(nav.pagina, 'Ficha guardada').first().waitFor();
    await dormir(2000);
    assert.equal(puts, 2, 'el segundo Enter llegó a disparar otra escritura');
    const f = await ficha(dni);
    assert.equal(f.observacion, 'texto que no se puede perder');
    assert.deepEqual(conflictos(nav), [], `ningun 409 propio (${puts} PUT)`);
    assert.equal(await nav.pagina.locator('.panel-conflicto').count(), 0);
  });

  it('PAD-26 falla el segundo guardado (condiciones) sin conexion: el reintento no da 409', async () => {
    const dni = '90000026';
    const nav = await conFicha(dni);
    await nav.pagina.route(DETALLE, solo('POST', (r) => r.abort('internetdisconnected')));
    await guardarFicha(nav.pagina);
    await errorPanel(nav.pagina);
    await loEscritoSigue(nav.pagina);
    await nav.pagina.unroute(DETALLE);
    await reintentarYComprobar(nav, dni);
  });

  it('PAD-26 500 al guardar las condiciones: avisa y no dice "Ficha guardada"', {
    todo: 'QA-007: un 500 de POST detalle-votante se trata como exito y las condiciones se pierden',
  }, async () => {
    const dni = '90000029';
    const nav = await conFicha(dni);
    await nav.pagina.route(DETALLE, solo('POST', (r) => r.fulfill({ status: 500, json: { success: false, message: 'Error interno' } })));
    await guardarFicha(nav.pagina);
    await hasta(async () => (await aviso(nav.pagina, 'Ficha guardada').count()) > 0
      || (await nav.pagina.locator('#panel-error', { hasText: /\S/ }).count()) > 0, { que: 'una respuesta en pantalla' });
    assert.equal((await ficha(dni))?.es_nuevo_votante ?? false, false, 'la condicion no llego a la base');
    await loEscritoSigue(nav.pagina);
  });

  it('S026: una escritura rechazada con 429 no se informa como guardada (ficha)', {
    todo: 'QA-008: el 429 de una escritura se trata como exito',
  }, async () => {
    const dni = '90000031';
    const nav = await conFicha(dni);
    const antes = await ficha(dni);
    await nav.pagina.route(PUT, solo('PUT', (r) => r.fulfill({ status: 429, json: { success: false, message: 'Demasiadas solicitudes' } })));
    await nav.pagina.route(DETALLE, solo('POST', (r) => r.fulfill({ status: 429, json: { success: false, message: 'Demasiadas solicitudes' } })));
    await guardarFicha(nav.pagina);
    await hasta(async () => (await aviso(nav.pagina, 'Ficha guardada').count()) > 0
      || (await nav.pagina.locator('#panel-error', { hasText: /\S/ }).count()) > 0, { que: 'una respuesta en pantalla' });
    assert.deepEqual(await ficha(dni), antes);
    await loEscritoSigue(nav.pagina);
  });

  it('S026: una escritura rechazada con 429 no se informa como guardada (tabla)', {
    todo: 'QA-008: el 429 de una escritura se trata como exito',
  }, async () => {
    const dni = '90000032';
    const nav = await abrir(await nuevoUsuario('encargado_relevamiento'));
    await filtrarPorDni(nav.pagina, dni);
    const antes = await ficha(dni);
    const [nueva] = ['PJ', 'UCR', 'Indeciso'].filter((c) => c !== antes?.opcion_politica);
    await nav.pagina.route(PUT, solo('PUT', (r) => r.fulfill({ status: 429, json: { success: false, message: 'Demasiadas solicitudes' } })));
    await radio(nav.pagina, dni, nueva).click();
    await nav.pagina.locator('.aviso-texto').first().waitFor();
    assert.equal(await aviso(nav.pagina, 'Relevamiento actualizado').count(), 0);
    assert.equal(await marcado(nav.pagina, dni, nueva), false);
  });
});
