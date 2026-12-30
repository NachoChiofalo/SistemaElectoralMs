/**
 * ACC-18: "Intentos fallidos de login limitados por IP y usuario (10 por ventana de 15
 * minutos, por defecto)" (docs/funcional/acceso.md). Se usa el limite por defecto: no se
 * fija ninguna variable RATE_LIMIT_*.
 */

const { src, escuchar, baseFalsa } = require('./ayuda');

delete process.env.DATABASE_URL;
for (const nombre of Object.keys(process.env)) {
  if (nombre.startsWith('RATE_LIMIT_') || nombre === 'TRUST_PROXY') delete process.env[nombre];
}

const test = require('node:test');
const assert = require('node:assert/strict');

test('ACC-18: el undecimo intento fallido se limita, por IP y usuario, con ventana de 15 minutos', async (t) => {
  baseFalsa(t); // el usuario no existe: todo login falla
  const { crearApp } = src('core/app');
  const http = await escuchar(crearApp(src('modules')).app);
  t.after(http.cerrar);

  const intentar = (username, ip = '203.0.113.1') => http.pedir('POST', '/api/auth/login', {
    body: { username, password: 'clave-incorrecta' },
    headers: { 'X-Forwarded-For': ip },
  });

  for (let i = 1; i <= 10; i += 1) {
    const res = await intentar('ana');
    assert.equal(res.status, 401, `intento ${i}`);
    assert.equal(res.headers.get('ratelimit-policy'), '10;w=900', '10 cada 900 segundos');
  }

  assert.equal((await intentar('ana')).status, 429, 'el undecimo se limita');
  assert.equal((await intentar('ANA')).status, 429, 'cambiar mayusculas no abre otro cupo');
  assert.equal((await intentar('juan')).status, 401, 'otro usuario desde la misma IP sigue pudiendo');
  assert.equal((await intentar('ana', '203.0.113.2')).status, 401, 'el mismo usuario desde otra IP tambien');
});
