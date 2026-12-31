/**
 * Ayuda comun de los tests de QA. No es un test (no termina en .test.js).
 *
 * Requerirlo ANTES que cualquier cosa de src/: fija el entorno para que config.js no lea
 * ningun .env.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secreto-de-test-suficientemente-largo-para-validar';
process.env.LOG_LEVEL = 'error';

const path = require('path');
const { Client } = require('pg');

const src = (ruta) => require(path.join('..', '..', 'src', ruta));

/** Se niega a usar cualquier base que no sea local (R-01). */
function urlLocal(valor) {
  const url = new URL(valor);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  // ?host= y ?hostaddr= pisan el host de la URL: tampoco se aceptan.
  if (!local || url.searchParams.has('host') || url.searchParams.has('hostaddr')) {
    throw new Error(`DATABASE_URL_TEST tiene que apuntar a localhost, no a ${url.hostname}`);
  }
  return url;
}

/**
 * Cada archivo de QA usa su propia base dentro del servidor de DATABASE_URL_TEST:
 * migraciones.test.js borra esquemas y node --test corre los archivos en paralelo.
 *
 * Fija DATABASE_URL en el acto y devuelve como crearla y borrarla.
 */
function prepararBase(sufijo) {
  if (!process.env.DATABASE_URL_TEST) {
    delete process.env.DATABASE_URL;
    return null;
  }
  const original = urlLocal(process.env.DATABASE_URL_TEST);
  const nombre = `qa_${sufijo}_${process.pid}`;
  const propia = new URL(original);
  propia.pathname = `/${nombre}`;
  process.env.DATABASE_URL = propia.toString();

  const comoAdmin = async (sql) => {
    const cliente = new Client({ connectionString: original.toString() });
    await cliente.connect();
    try {
      await cliente.query(sql);
    } finally {
      await cliente.end();
    }
  };

  return {
    crear: () => comoAdmin(`CREATE DATABASE ${nombre}`),
    borrar: () => comoAdmin(`DROP DATABASE IF EXISTS ${nombre} WITH (FORCE)`),
  };
}

async function escuchar(app) {
  const servidor = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${servidor.address().port}`;

  async function pedir(metodo, ruta, { token, body, headers = {} } = {}) {
    const res = await fetch(`${base}${ruta}`, {
      method: metodo,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const texto = await res.text();
    let cuerpo = null;
    try { cuerpo = JSON.parse(texto); } catch { /* CSV o vacio */ }
    return { status: res.status, cuerpo, texto, headers: res.headers };
  }

  const cerrar = () => new Promise((resolve) => {
    servidor.closeAllConnections();
    servidor.close(resolve);
  });

  return { pedir, cerrar, url: base };
}

/** La aplicacion real, con sus modulos, sobre una base propia recien migrada. */
async function arrancarConBase(base) {
  await base.crear();
  const db = src('core/db');
  const { migrarTodo } = src('core/migrations');
  const { crearApp } = src('core/app');
  const modulos = src('modules');
  const bcrypt = require('bcryptjs');
  const AuthRepository = src('modules/auth/repository');

  await migrarTodo(modulos);
  const { app } = crearApp(modulos);
  const http = await escuchar(app);
  const repo = new AuthRepository(db);
  const CLAVE = 'clave-de-prueba-1';

  async function crearUsuario(username, rol) {
    const { id } = await repo.rolPorNombre(rol);
    const usuario = await repo.crearUsuario({
      username, passwordHash: await bcrypt.hash(CLAVE, 4), nombre_completo: username, email: null, rolId: id,
    });
    return usuario.id;
  }

  /** Login por HTTP: devuelve el access token. */
  async function entrar(username) {
    const res = await http.pedir('POST', '/api/auth/login', { body: { username, password: CLAVE } });
    if (res.status !== 200) throw new Error(`login de ${username}: ${res.status} ${res.texto}`);
    return res.cuerpo.data.accessToken;
  }

  async function cerrar() {
    await http.cerrar();
    await db.cerrar();
    await base.borrar();
  }

  return { db, pedir: http.pedir, crearUsuario, entrar, cerrar, CLAVE };
}

/**
 * Reemplaza el acceso a datos por uno que solo anota las llamadas: para los tests sin base,
 * donde ninguna consulta deberia llegar a ejecutarse.
 */
function baseFalsa(t) {
  const db = src('core/db');
  const consultas = [];
  const anotar = (respuesta) => async (sql) => { consultas.push(sql); return respuesta; };
  t.mock.method(db, 'query', anotar({ rows: [], rowCount: 0 }));
  t.mock.method(db, 'unaFila', anotar(null));
  t.mock.method(db, 'filas', anotar([]));
  t.mock.method(db, 'transaccion', anotar(undefined));
  return consultas;
}

module.exports = { src, urlLocal, prepararBase, escuchar, arrancarConBase, baseFalsa };
