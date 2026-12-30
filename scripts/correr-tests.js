/**
 * Corre los tests con `node --test`, armando la lista de archivos aca.
 *
 * Node 20 no expande patrones y el shell de Windows tampoco: con el patron en package.json,
 * el CI (Node 20) no encontraba ningun test (QA-005). Toma los *.test.js de test/ y sus
 * subcarpetas; las E2E (*.e2e.js) quedan afuera.
 */
const { readdirSync } = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');

const raiz = path.join(__dirname, '..');
const archivos = readdirSync(path.join(raiz, 'test'), { recursive: true })
  .filter((f) => f.endsWith('.test.js'))
  .map((f) => path.join('test', f))
  .sort();

if (archivos.length === 0) {
  console.error('No se encontraron tests en test/.');
  process.exit(1);
}

const { status } = spawnSync(process.execPath, ['--test', ...process.argv.slice(2), ...archivos], {
  cwd: raiz,
  stdio: 'inherit',
});
process.exit(status ?? 1);
