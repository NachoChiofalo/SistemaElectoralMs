/** QA-018: el registro de accesos no guarda el DNI ni lo que se busco. */

const test = require('node:test');
const assert = require('node:assert/strict');

const { src } = require('./ayuda');

const { rutaParaLog } = src('core/logger');

test('QA-018: la ruta que se registra no lleva datos personales', () => {
  const casos = {
    '/api/padron/votantes?apellido=Prueba&opcion=x': '/api/padron/votantes',
    '/api/padron/votantes/12345678': '/api/padron/votantes/:dni',
    '/api/padron/relevamientos/12345678?v=1': '/api/padron/relevamientos/:dni',
    '/api/padron/detalle-votante/ab-1': '/api/padron/detalle-votante/:dni',
    '/api/territorio/x/12345678/y': '/api/territorio/x/:dni/y',
    '/api/comicio/7/mesas/3': '/api/comicio/7/mesas/3',
  };
  for (const [url, esperada] of Object.entries(casos)) assert.equal(rutaParaLog(url), esperada);
});
