/**
 * Sesion y usuarios contra PostgreSQL real, por HTTP: ACC-11, ACC-19, ACC-21, ACC-22,
 * ACC-28, ACC-29 y los hallazgos QA-001, QA-003, QA-004, QA-009, QA-012, QA-013, QA-020 y QA-021.
 *
 * Reglas: R-04, docs/funcional/acceso.md y la tabla de permisos de 06-api-y-datos.
 */

const { prepararBase, arrancarConBase } = require('./ayuda');

process.env.RATE_LIMIT_ENABLED = 'false';
// TTL largo a proposito: un cambio que solo rigiera al vencer la cache tiene que fallar.
process.env.SESSION_CACHE_TTL_MS = String(3 * 60 * 60 * 1000);
delete process.env.INACTIVITY_TIMEOUT_MINUTES;

const base = prepararBase('sesion');

const test = require('node:test');
const assert = require('node:assert/strict');

const MINUTO = 60 * 1000;
const RECHAZO = [401, 403];

test('sesion y usuarios contra Postgres real', { skip: !base && 'requiere DATABASE_URL_TEST' }, async (t) => {
  const app = await arrancarConBase(base);
  t.after(app.cerrar);
  const { db, pedir, crearUsuario, entrar } = app;

  await crearUsuario('admin', 'administrador');
  const admin = await entrar('admin');

  const yo = (token) => pedir('GET', '/api/auth/me', { token });

  async function nuevaSesion(username, rol = 'encargado_relevamiento') {
    const id = await crearUsuario(username, rol);
    const token = await entrar(username);
    assert.equal((await yo(token)).status, 200, 'la sesion sirve antes del cambio (y queda cacheada)');
    return { id, token };
  }

  const sesionesDe = async (id) => (await db.unaFila(
    'SELECT COUNT(*)::int AS n FROM active_sessions WHERE user_id = $1', [id],
  )).n;

  const envejecer = (id, minutos) => db.query(
    "UPDATE active_sessions SET last_activity = CURRENT_TIMESTAMP - ($2 || ' minutes')::interval WHERE user_id = $1",
    [id, String(minutos)],
  );

  await t.test('ACC-11: cada rol tiene exactamente los permisos de la tabla', async () => {
    const permisosDe = async (rol) => (await db.filas(
      `SELECT p.codigo FROM rol_permisos rp
         JOIN roles r ON r.id = rp.rol_id JOIN permisos p ON p.id = rp.permiso_id
        WHERE r.nombre = $1`, [rol],
    )).map((f) => f.codigo).sort();

    assert.deepEqual(await permisosDe('consultor'), ['dashboard.view', 'resultados.export', 'resultados.view']);
    assert.deepEqual(await permisosDe('encargado_relevamiento'),
      ['dashboard.view', 'padron.edit', 'padron.relevamiento', 'padron.view']);
    const todos = (await db.filas('SELECT codigo FROM permisos')).map((f) => f.codigo).sort();
    assert.deepEqual(await permisosDe('administrador'), todos);
  });

  await t.test('ACC-19: un segundo login cierra la sesion anterior (R-04)', async () => {
    const { token: primero } = await nuevaSesion('doble');
    const segundo = await entrar('doble');

    assert.equal((await yo(primero)).status, 401, 'el token anterior ya no sirve');
    assert.equal((await yo(segundo)).status, 200);
  });

  await t.test('QA-009: el logout de la sesion reemplazada no cierra la nueva (R-04)', async () => {
    const { id, token: primero } = await nuevaSesion('reemplazada');
    const segundo = await entrar('reemplazada');

    assert.equal((await pedir('POST', '/api/auth/logout', { token: primero })).status, 200);

    assert.equal((await yo(segundo)).status, 200, 'la sesion nueva sigue abierta');
    assert.equal(await sesionesDe(id), 1);
    const refresh = await db.unaFila('SELECT COUNT(*)::int AS n FROM refresh_tokens WHERE user_id = $1', [id]);
    assert.ok(refresh.n >= 1, 'conserva el refresh token de la sesion nueva');

    assert.equal((await pedir('POST', '/api/auth/logout', { token: segundo })).status, 200);
    assert.equal(await sesionesDe(id), 0, 'el logout propio si la cierra');
  });

  await t.test('ACC-21: 29 minutos sin actividad no cierran la sesion; 31 si', async () => {
    const dentro = await crearUsuario('dentro', 'consultor');
    const tokenDentro = await entrar('dentro');
    await envejecer(dentro, 29);
    assert.equal((await yo(tokenDentro)).status, 200);

    const fuera = await crearUsuario('fuera', 'consultor');
    const tokenFuera = await entrar('fuera');
    await envejecer(fuera, 31);
    assert.equal((await yo(tokenFuera)).status, 401);
    assert.equal(await sesionesDe(fuera), 0, 'la sesion queda cerrada');
    assert.equal((await yo(tokenFuera)).status, 401);
  });

  await t.test('ACC-21: tambien vence una sesion que ya estaba cacheada en el proceso', async (s) => {
    const { id, token } = await nuevaSesion('cacheada');
    const real = Date.now.bind(Date);
    let adelanto = 29 * MINUTO;
    s.mock.method(Date, 'now', () => real() + adelanto);

    assert.equal((await yo(token)).status, 200, 'a los 29 minutos sigue');
    adelanto += 31 * MINUTO;
    assert.equal((await yo(token)).status, 401, '31 minutos despues del ultimo pedido, vence');
    assert.equal(await sesionesDe(id), 0);
    assert.equal((await yo(token)).status, 401, 'no revive');
  });

  const renovar = (refreshToken) => pedir('POST', '/api/auth/refresh', { body: { refreshToken } });

  async function ingresar(username) {
    const id = await crearUsuario(username, 'consultor');
    const res = await pedir('POST', '/api/auth/login', { body: { username, password: app.CLAVE } });
    assert.equal(res.status, 200);
    return { id, ...res.cuerpo.data };
  }

  await t.test('QA-012: cerrada por inactividad, la sesion no se puede renovar', async () => {
    const detectada = await ingresar('inactivo');
    await envejecer(detectada.id, 31);
    assert.equal((await yo(detectada.accessToken)).status, 401);
    assert.equal((await renovar(detectada.refreshToken)).status, 401);

    // Sin ningun pedido previo que la diera por vencida: es lo que pasa con el token vencido.
    const sinDetectar = await ingresar('dormido');
    await envejecer(sinDetectar.id, 31);
    assert.equal((await renovar(sinDetectar.refreshToken)).status, 401);

    const reciente = await ingresar('reciente');
    await envejecer(reciente.id, 29);
    assert.equal((await renovar(reciente.refreshToken)).status, 200, 'dentro del limite se renueva');
  });

  await t.test('QA-013: cambiar o resetear la clave cierra la sesion abierta y su renovacion', async () => {
    const reseteado = await ingresar('reseteado');
    assert.equal((await yo(reseteado.accessToken)).status, 200);
    const reset = await pedir('POST', `/api/users/${reseteado.id}/reset-password`, {
      token: admin, body: { newPassword: 'otra-clave-nueva-1' },
    });
    assert.equal(reset.status, 200);
    assert.equal((await yo(reseteado.accessToken)).status, 401);
    assert.equal((await renovar(reseteado.refreshToken)).status, 401);

    const propio = await ingresar('propio');
    const cambio = await pedir('POST', '/api/users/change-password', {
      token: propio.accessToken, body: { currentPassword: app.CLAVE, newPassword: 'otra-clave-nueva-2' },
    });
    assert.equal(cambio.status, 200);
    assert.equal((await yo(propio.accessToken)).status, 401);
    assert.equal((await renovar(propio.refreshToken)).status, 401);
  });

  const ultimaAuditoria = (operacion, columna, valor) => db.unaFila(
    `SELECT usuario_username, datos_nuevos, detalles FROM padron.auditoria
     WHERE operacion = $1 AND ${columna} = $2 ORDER BY id DESC LIMIT 1`, [operacion, valor]);

  await t.test('QA-020: un login fallido con un usuario muy largo igual queda auditado', async () => {
    const largo = 'x'.repeat(300);
    const res = await pedir('POST', '/api/auth/login', { body: { username: largo, password: 'mala' } });
    assert.equal(res.status, 401);
    assert.ok(await ultimaAuditoria('LOGIN_FALLIDO', 'usuario_username', largo.slice(0, 100)));
  });

  await t.test('QA-021: editar el propio perfil se valida y queda auditado', async () => {
    const id = await crearUsuario('perfil', 'consultor');
    const token = await entrar('perfil');
    const editar = (body) => pedir('PUT', '/api/users/profile', { token, body });

    for (const body of [{ nombre_completo: 'x'.repeat(101) }, { nombre_completo: '  ' }, { email: 7 }]) {
      assert.equal((await editar(body)).status, 400, JSON.stringify(body).slice(0, 40));
    }
    assert.equal((await editar({ nombre_completo: 'Nombre Nuevo' })).status, 200);

    const registro = await ultimaAuditoria('MODIFICAR', 'entidad_id', String(id));
    assert.match(JSON.stringify(registro.datos_nuevos), /Nombre Nuevo/);
  });

  await t.test('ACC-22: despues del logout el token queda revocado', async () => {
    const { id, token } = await nuevaSesion('saliente');
    const { session_jti: jti } = await db.unaFila('SELECT session_jti FROM active_sessions WHERE user_id = $1', [id]);

    assert.equal((await pedir('POST', '/api/auth/logout', { token })).status, 200);
    assert.equal((await yo(token)).status, 401);

    // Aun si la sesion reapareciera con el mismo jti, el token esta revocado.
    await db.query('INSERT INTO active_sessions (user_id, session_jti) VALUES ($1, $2)', [id, jti]);
    assert.equal((await yo(token)).status, 401);
  });

  await t.test('ACC-29: desactivar por PATCH rige en el pedido siguiente', async () => {
    const { id, token } = await nuevaSesion('baja-patch');
    const res = await pedir('PATCH', `/api/users/${id}/status`, { token: admin, body: { activo: false } });
    assert.equal(res.status, 200);
    assert.ok(RECHAZO.includes((await yo(token)).status));
  });

  await t.test('ACC-29: desactivar por PUT rige en el pedido siguiente', async () => {
    const { id, token } = await nuevaSesion('baja-put');
    const res = await pedir('PUT', `/api/users/${id}`, { token: admin, body: { activo: false } });
    assert.equal(res.status, 200);
    assert.ok(RECHAZO.includes((await yo(token)).status));
  });

  await t.test('ACC-29: quitar el rol administrador rige en el pedido siguiente', async () => {
    const { id, token } = await nuevaSesion('ex-admin', 'administrador');
    assert.equal((await pedir('GET', '/api/users', { token })).status, 200);

    const res = await pedir('PUT', `/api/users/${id}`, { token: admin, body: { rol: 'consultor' } });
    assert.equal(res.status, 200);
    assert.ok(RECHAZO.includes((await pedir('GET', '/api/users', { token })).status));
  });

  await t.test('ACC-29 / QA-001: un cambio de rol quita los permisos del rol anterior en el pedido siguiente',
    async () => {
      const { id, token } = await nuevaSesion('ex-encargado');
      assert.equal((await pedir('GET', '/api/padron/votantes', { token })).status, 200);

      const res = await pedir('PUT', `/api/users/${id}`, { token: admin, body: { rol: 'consultor' } });
      assert.equal(res.status, 200);

      const despues = await pedir('GET', '/api/padron/votantes', { token });
      assert.ok(RECHAZO.includes(despues.status), `consultor leyendo el padron: ${despues.status}`);
    });

  await t.test('ACC-28: desactivarse a si mismo por la ruta de estado se rechaza', async () => {
    const id = await crearUsuario('admin-patch', 'administrador');
    const token = await entrar('admin-patch');

    const res = await pedir('PATCH', `/api/users/${id}/status`, { token, body: { activo: false } });
    assert.equal(res.status, 400);
    assert.equal((await db.unaFila('SELECT activo FROM usuarios WHERE id = $1', [id])).activo, true);
  });

  await t.test('ACC-28 / QA-004: desactivarse a si mismo por la edicion de usuario tambien se rechaza',
    async () => {
      const id = await crearUsuario('admin-put', 'administrador');
      const token = await entrar('admin-put');

      const res = await pedir('PUT', `/api/users/${id}`, { token, body: { activo: false } });
      const { activo } = await db.unaFila('SELECT activo FROM usuarios WHERE id = $1', [id]);
      assert.equal(activo, true, `la cuenta quedo desactivada (respuesta ${res.status})`);
      assert.ok(res.status >= 400 && res.status < 500);
    });

  await t.test('ACC-16 / QA-003: con clave mala, una cuenta inactiva responde igual que una inexistente',
    async () => {
      const id = await crearUsuario('inactiva', 'consultor');
      await db.query('UPDATE usuarios SET activo = false WHERE id = $1', [id]);

      const intentar = async (username) => {
        const res = await pedir('POST', '/api/auth/login', { body: { username, password: 'no-es-la-clave' } });
        return { status: res.status, message: res.cuerpo.message };
      };

      assert.deepEqual(await intentar('inactiva'), await intentar('no-existe'));

      const conClave = await pedir('POST', '/api/auth/login', { body: { username: 'inactiva', password: app.CLAVE } });
      assert.equal(conClave.status, 403, 'quien sabe la clave se entera de que esta inactiva');
    });
});
