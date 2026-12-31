/**
 * QA-014 (BE-036): sin sesion, el login no acepta cuerpos grandes en ningun formato, un pedido
 * ya limitado no llega a parsearse y el usuario no se guarda entero en el limite de intentos.
 */

const { src, escuchar, baseFalsa } = require('./ayuda');

delete process.env.DATABASE_URL;
for (const nombre of Object.keys(process.env)) {
  if (nombre.startsWith('RATE_LIMIT_') || nombre === 'TRUST_PROXY') delete process.env[nombre];
}
process.env.RATE_LIMIT_MAX = '30';

const test = require('node:test');
const assert = require('node:assert/strict');

const GRANDE = 'a'.repeat(20 * 1024); // supera los 16 KB de /api/auth, no el limite general

test('QA-014: cuerpo y memoria del login sin sesion', async (t) => {
  baseFalsa(t);
  const { crearApp } = src('core/app');
  const http = await escuchar(crearApp(src('modules')).app);
  t.after(http.cerrar);

  const desde = (ip) => ({ 'X-Forwarded-For': ip });
  const formulario = (cuerpo, ip) => fetch(`${http.url}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...desde(ip) },
    body: cuerpo,
  });

  await t.test('JSON y formulario de mas de 16 KB se rechazan con 413', async () => {
    const json = await http.pedir('POST', '/api/auth/login', {
      body: { username: GRANDE, password: 'x' }, headers: desde('203.0.113.10'),
    });
    assert.equal(json.status, 413);
    assert.equal((await formulario(`username=${GRANDE}&password=x`, '203.0.113.11')).status, 413);
  });

  await t.test('BE-036: fuera del login, un cuerpo de mas de 1 MB se rechaza sin sesion; uno normal llega al control de sesion', async () => {
    const enviar = (kb) => http.pedir('PUT', '/api/padron/relevamientos/90000001', {
      body: { observacion: 'a'.repeat(kb * 1024) }, headers: desde('203.0.113.14'),
    });
    assert.equal((await enviar(1100)).status, 413);
    assert.equal((await enviar(900)).status, 401);
  });

  await t.test('pasado el limite de pedidos, el cuerpo ni se lee', async () => {
    for (let i = 0; i < 30; i += 1) await http.pedir('GET', '/api/auth/me', { headers: desde('203.0.113.12') });
    // JSON roto: si se parseara antes del limite, responderia 400.
    const roto = await fetch(`${http.url}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...desde('203.0.113.12') },
      body: '{"username":',
    });
    assert.equal(roto.status, 429);
  });

  await t.test('dos usuarios que solo difieren despues del caracter 51 comparten cupo', async () => {
    const intentar = (sufijo) => http.pedir('POST', '/api/auth/login', {
      body: { username: 'u'.repeat(60) + sufijo, password: 'mala' }, headers: desde('203.0.113.13'),
    });
    for (let i = 0; i < 10; i += 1) assert.equal((await intentar(i)).status, 401);
    assert.equal((await intentar('otro')).status, 429);
  });
});
