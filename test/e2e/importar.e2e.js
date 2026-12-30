/**
 * E2E-05 (RES-15): importar un CSV y ver padron, resultados y mapa.
 *
 * Reglas: docs/funcional/padron.md (importar), resultados.md, R-13 (un fallecido sigue en el padron pero
 * no cuenta en ningun calculo). La pantalla no tiene boton para importar: se importa por la API.
 *
 * No se comprueban los contadores de ubicacion del mapa frente al fallecido: es la pregunta Q1.
 */
const { prepararEntorno, filtrarPorDni, hasta } = require('./ayuda');

const entorno = prepararEntorno('importar');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { cargarTerritorio } = require('./territorio-sintetico');

// 12 votantes: 6 en una manzana del radio 1 y 6 en una del radio 2.
const FILAS = Array.from({ length: 12 }, (_, i) => {
  const n = i + 1;
  return [`930000${String(n).padStart(2, '0')}`, 1980, `Importado${String(n).padStart(2, '0')}`, 'Núñez',
    `GRL PAZ ${n <= 6 ? 111 : 251}`, 'A', '1', n % 2 ? 'F' : 'M'];
});
const CSV = ['DNI,AÑO NAC,APELLIDO,NOMBRE,DOMICILIO,TIPO_EJEMPL,CIRCUITO,S', ...FILAS.map((f) => f.join(','))].join('\n');
const FALLECIDO = '93000001';

describe('importar y ver los totales', { timeout: 120_000 }, () => {
  let nav;

  before(async () => {
    await entorno.iniciar({ semilla: false });
    const { db } = entorno.estado;
    await cargarTerritorio(db);
    const admin = await entorno.nuevoUsuario('administrador');
    nav = await entorno.abrir(admin, null);
    const { token } = nav;

    const form = new FormData();
    form.append('csv', new Blob([CSV], { type: 'text/csv' }), 'padron.csv');
    const imp = await entorno.pedir('POST', '/api/padron/importar-csv', { token, form });
    assert.equal(imp.status, 200, imp.texto);
    await hasta(async () => (await db.unaFila("SELECT COUNT(*)::int AS n FROM territorio.ubicaciones WHERE estado = 'ok'")).n === 12,
      { que: 'la ubicacion automatica tras importar' });

    // 5 relevados: el fallecido y uno mas en el radio 1, tres en el radio 2.
    for (const [dni, opcion] of [[FALLECIDO, 'PJ'], ['93000002', 'UCR'], ['93000007', 'UCR'], ['93000008', 'UCR'], ['93000009', 'PJ']]) {
      const r = await entorno.pedir('PUT', `/api/padron/relevamientos/${dni}`, { token, body: { opcionPolitica: opcion, version: 0 } });
      assert.equal(r.status, 200, r.texto);
    }
    const det = await entorno.pedir('POST', '/api/padron/detalle-votante', { token, body: { dni: FALLECIDO, condiciones: { estaFallecido: true } } });
    assert.equal(det.status, 200, det.texto);
  });
  after(() => entorno.cerrar());

  const numero = async (locator) => Number((await locator.innerText()).replace(/\./g, '').trim());

  it('el padron lista a los 12, con acentos, y el fallecido sigue apareciendo (R-13)', async () => {
    const { pagina } = nav;
    await pagina.goto(`${entorno.estado.url}/index.html`);
    await pagina.locator('tr[data-dni]').first().waitFor();
    assert.equal(await pagina.locator('tr[data-dni]').count(), 12);
    assert.match(await pagina.locator('#tabla-info').innerText(), /de 12 registros/);
    await filtrarPorDni(pagina, FALLECIDO);
    assert.match(await pagina.locator(`tr[data-dni="${FALLECIDO}"]`).innerText(), /Núñez/);
    assert.equal(await pagina.locator(`tr[data-dni="${FALLECIDO}"] .marca-fallecido`).count(), 1);
  });

  it('R-13: la franja de avance del padron no cuenta al fallecido', async () => {
    const { pagina } = nav;
    await pagina.goto(`${entorno.estado.url}/index.html`);
    await pagina.locator('.avance-cifras').waitFor();
    assert.match((await pagina.locator('.avance-cifras').innerText()).replace(/\s+/g, ' '), /^4 de 11 relevados/);
  });

  it('R-13: resultados cuenta 11 votantes, 4 relevados y los votos sin el fallecido', async () => {
    const { pagina } = nav;
    await pagina.goto(`${entorno.estado.url}/resultados.html`);
    await pagina.locator('#stats-generales .stat-card.total').waitFor();
    assert.equal(await numero(pagina.locator('#stats-generales .total .stat-number')), 11);
    assert.equal(await numero(pagina.locator('#stats-generales .relevados .stat-number')), 4);
    const tarjeta = (etiqueta) => pagina.locator('#stats-generales .stat-card', { has: pagina.getByText(etiqueta, { exact: true }) });
    assert.equal(await numero(tarjeta('UCR').locator('.stat-number')), 3);
    assert.equal(await numero(tarjeta('PJ').locator('.stat-number')), 1);
    assert.equal(await tarjeta('UCR').locator('.stat-percentage').innerText(), '75,00%', 'porcentaje sobre relevados');
  });

  it('R-13: las zonas del mapa suman los mismos 11 votantes que resultados', async () => {
    const { pagina } = nav;
    await pagina.goto(`${entorno.estado.url}/mapa.html`);
    await pagina.locator('svg.mapa-svg').waitFor();
    await pagina.locator('#btn-vista').click();
    const votantes = (await pagina.locator('.mapa-lista tbody tr td:nth-child(2)').allTextContents())
      .map((t) => Number(t.trim()) || 0);
    assert.deepEqual(votantes.filter(Boolean).sort((a, b) => a - b), [5, 6]);
    await pagina.locator('#btn-nivel-barrio').click();
    const porRadio = (await pagina.locator('.mapa-lista tbody tr td:nth-child(2)').allTextContents()).map(Number);
    assert.deepEqual(porRadio.sort((a, b) => a - b), [5, 6]);
  });
});
