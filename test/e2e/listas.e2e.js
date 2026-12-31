/**
 * FE-037: en Listas, mover, quitar o desplegar una fila no pierde el foco del teclado.
 */
const { prepararEntorno } = require('./ayuda');

const entorno = prepararEntorno('listas');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

describe('listas con teclado', { timeout: 120_000 }, () => {
  let pagina;
  let nav;

  before(async () => {
    await entorno.iniciar();
    nav = await entorno.abrir(await entorno.nuevoUsuario('administrador'), '/listas.html');
    pagina = nav.pagina;
    await pagina.getByRole('button', { name: 'Nueva lista' }).first().click();
  });
  after(() => entorno.cerrar());

  /** Donde quedo el foco: accion, candidato y suplente. */
  const foco = () => pagina.evaluate(() => {
    const el = document.activeElement;
    return [
      el.dataset.accion,
      el.closest('[data-candidato-indice]')?.dataset.candidatoIndice,
      el.closest('[data-suplente-indice]')?.dataset.suplenteIndice,
    ].filter((x) => x !== undefined).join(' ');
  });
  const pulsar = async (selector) => {
    await pagina.locator(selector).focus();
    await pagina.keyboard.press('Enter');
    return foco();
  };
  const candidato = (i, accion) => `[data-candidato-indice="${i}"] [data-accion="${accion}-candidato"]`;
  const suplente = (i, accion) => `[data-suplente-indice="${i}"] [data-accion="${accion}-suplente"]`;

  async function dejar(cantidad, filas, agregar) {
    while (await pagina.locator(filas).count() < cantidad) await pagina.locator(agregar).click();
  }

  it('candidatos: el foco acompaña a la fila', async () => {
    await dejar(3, '.candidato-nombre', '[data-accion="agregar-candidato"]');
    assert.equal(await pulsar(candidato(0, 'bajar')), 'bajar-candidato 1');
    assert.equal(await pulsar(candidato(1, 'bajar')), 'subir-candidato 2', 'al final, Bajar queda deshabilitado');
    assert.equal(await pulsar(candidato(1, 'subir')), 'bajar-candidato 0');
    assert.equal(await pulsar(candidato(2, 'quitar')), 'quitar-candidato 1', 'era la ultima');
    assert.equal(await pulsar('[data-candidato-indice="0"] [data-accion="toggle-detalle"]'), 'toggle-detalle 0');
  });

  it('suplentes: igual, y al quitar el ultimo va a Agregar', async () => {
    await dejar(2, '.suplente-nombre', '[data-accion="agregar-suplente"]');
    assert.equal(await pulsar(suplente(0, 'bajar')), 'subir-suplente 0 1');
    assert.equal(await pulsar(suplente(1, 'quitar')), 'quitar-suplente 0 0');
    assert.equal(await pulsar(suplente(0, 'quitar')), 'agregar-suplente 0');
    assert.equal(await pulsar(candidato(1, 'quitar')), 'quitar-candidato 0');
    assert.equal(await pulsar(candidato(0, 'quitar')), 'agregar-candidato');
    assert.deepEqual(nav.errores, []);
  });
});
