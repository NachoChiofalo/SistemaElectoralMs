/**
 * Capas sinteticas para el mapa (la misma geometria de test/migraciones.test.js): una calle de dos
 * cuadras (GRL PAZ) con una manzana a cada lado, y dos radios censales. Sin red. No es una prueba.
 */
const { src } = require('./ayuda');

const LAT0 = -32.75; const LON0 = -64.33; const M = 111320;
const pt = (x, y) => [LON0 + x / (M * Math.cos((LAT0 * Math.PI) / 180)), LAT0 + y / M];
const caja = (x0, y0, x1, y1) => [[pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1), pt(x0, y0)]];

const capas = {
  tramos: [
    { nombre: 'GRL PAZ', aii: 101, afi: 199, aid: 102, afd: 200, camino: [pt(100, 0), pt(0, 0)] },
    { nombre: 'GRL PAZ', aii: 201, afi: 299, aid: 202, afd: 300, camino: [pt(200, 0), pt(100, 0)] },
  ],
  manzanas: [
    { id: 9001, anillos: caja(5, 10, 95, 90) }, { id: 9002, anillos: caja(5, -90, 95, -10) },
    { id: 9003, anillos: caja(105, 10, 195, 90) }, { id: 9004, anillos: caja(105, -90, 195, -10) },
  ],
  sectores: [
    { codigo: 'R1', nombre: 'Radio 1.1', anillos: caja(0, -100, 100, 100), poblacion: 50, viviendas: 20 },
    { codigo: 'R2', nombre: 'Radio 1.2', anillos: caja(100, -100, 200, 100), poblacion: 40, viviendas: 15 },
  ],
};

async function cargarTerritorio(db) {
  const { TerritorioRepository } = src('modules/territorio/repository');
  const { asignarSectores } = src('modules/territorio/capas');
  const repo = new TerritorioRepository(db);
  await db.transaccion((cliente) => repo.reemplazarCapas(cliente, {
    ...capas,
    asignacion: asignarSectores(capas.manzanas, capas.sectores),
    configuracion: { localidad: 'PRUEBA', fuente: 'e2e' },
  }));
}

module.exports = { cargarTerritorio };
