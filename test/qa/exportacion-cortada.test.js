/** QA-017: si el cliente corta la descarga, la exportacion termina y avisa cuanto habia salido. */

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

const { src } = require('./ayuda');

const { exportar } = src('modules/padron/exporter');

test('QA-017: con la conexion cortada la exportacion no queda colgada y cuenta lo enviado', async () => {
  const res = new EventEmitter();
  res.destroyed = false;
  res.end = () => {};
  res.destroy = () => { res.destroyed = true; };
  // El primer lote llena el socket y el cliente se va antes de que se vacie.
  let escrituras = 0;
  res.write = () => {
    escrituras += 1;
    if (escrituras < 3) return true; // BOM y encabezados
    setImmediate(() => { res.destroyed = true; res.emit('close'); });
    return false;
  };
  const lote = Array.from({ length: 2000 }, (_, i) => ({ dni: String(i), apellido: 'A', nombre: 'B' }));
  const db = { filas: async () => lote };
  const progreso = { filas: 0 };

  await assert.rejects(exportar(db, res, false, progreso), /corto la descarga/);
  assert.equal(progreso.filas, 2000);
});
