/**
 * Ayuda comun de las pruebas E2E. No es una prueba (no termina en .e2e.js ni en .test.js).
 *
 * Cada archivo levanta la aplicacion real, en este proceso, sobre una base propia creada en el
 * servidor local de DATABASE_URL_TEST, y la maneja con un Chromium ya instalado. No lee ningun .env
 * (NODE_ENV=test) y se niega a usar una base que no sea localhost (R-01).
 *
 * Requerirlo ANTES que cualquier cosa de src/.
 */
process.env.RATE_LIMIT_ENABLED = 'false';
delete process.env.INACTIVITY_TIMEOUT_MINUTES;

const fs = require('node:fs');
const path = require('node:path');
const { src, prepararBase, urlLocal } = require('../qa/ayuda');

const CHROMIUM = process.env.E2E_CHROMIUM || '/opt/pw-browsers/chromium';
const CLAVE = 'clave-de-prueba-1';
const SEMILLA = path.join(__dirname, '..', '..', 'scripts', 'datos-prueba-frontend.sql');

function prepararEntorno(sufijo) {
  if (!process.env.DATABASE_URL_TEST) {
    throw new Error('Las pruebas E2E requieren DATABASE_URL_TEST apuntando a un PostgreSQL local descartable.');
  }
  const base = prepararBase(`e2e_${sufijo}`);
  urlLocal(process.env.DATABASE_URL);

  const estado = {};
  let contador = 0;

  async function iniciar({ semilla = true } = {}) {
    await base.crear();
    const db = src('core/db');
    const { migrarTodo } = src('core/migrations');
    const { crearApp } = src('core/app');
    const modulos = src('modules');
    const AuthRepository = src('modules/auth/repository');
    await migrarTodo(modulos);
    if (semilla) await db.query(fs.readFileSync(SEMILLA, 'utf8'));

    const { app } = crearApp(modulos);
    const servidor = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const url = `http://127.0.0.1:${servidor.address().port}`;
    const { chromium } = require('playwright');
    const navegador = await chromium.launch({ executablePath: CHROMIUM, args: ['--disable-component-update', '--disable-background-networking', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
    Object.assign(estado, { db, servidor, navegador, url, repo: new AuthRepository(db), contextos: [] });
  }

  async function cerrar() {
    if (!estado.db) return;
    for (const c of estado.contextos) await c.close().catch(() => {});
    await estado.navegador?.close();
    estado.servidor?.closeAllConnections();
    await new Promise((resolve) => estado.servidor?.close(resolve));
    await estado.db.cerrar();
    await base.borrar();
  }

  /** Cada prueba usa sus propias cuentas: la sesion es unica (R-04) y no se pisan entre si. */
  async function nuevoUsuario(rol, prefijo = rol.slice(0, 5)) {
    const bcrypt = require('bcryptjs');
    contador += 1;
    const username = `${prefijo}${contador}`;
    const { id } = await estado.repo.rolPorNombre(rol);
    const creado = await estado.repo.crearUsuario({
      username, passwordHash: await bcrypt.hash(CLAVE, 4), nombre_completo: username, email: null, rolId: id,
    });
    return { id: creado.id, username, rol };
  }

  /** Pedido HTTP directo (la "otra persona"). */
  async function pedir(metodo, ruta, { token, body, form } = {}) {
    const res = await fetch(estado.url + ruta, {
      method: metodo,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const texto = await res.text();
    let cuerpo = null;
    try { cuerpo = JSON.parse(texto); } catch { /* CSV o vacio */ }
    return { status: res.status, cuerpo, texto };
  }

  async function login(usuario) {
    const res = await pedir('POST', '/api/auth/login', { body: { username: usuario.username, password: CLAVE } });
    if (res.status !== 200) throw new Error(`login de ${usuario.username}: ${res.status} ${res.texto}`);
    return res.cuerpo.data;
  }

  /**
   * Un navegador aparte (contexto) con la sesion de `usuario` ya iniciada. La sesion se siembra una
   * sola vez por pestaña: despues de un logout no se vuelve a escribir en localStorage.
   */
  async function abrir(usuario, ruta = '/index.html', { viewport = { width: 1366, height: 900 } } = {}) {
    const sesion = await login(usuario);
    const contexto = await estado.navegador.newContext({ viewport, acceptDownloads: true });
    estado.contextos.push(contexto);
    contexto.setDefaultTimeout(10_000);
    // Nada sale a terceros desde la prueba.
    await contexto.route((u) => !u.href.startsWith(estado.url), (r) => r.abort());
    await contexto.addInitScript((s) => {
      if (window.sessionStorage.getItem('e2e-sembrado')) return;
      window.sessionStorage.setItem('e2e-sembrado', '1');
      window.localStorage.setItem('authToken', s.accessToken);
      window.localStorage.setItem('refreshToken', s.refreshToken);
      window.localStorage.setItem('userData', JSON.stringify(s.user));
    }, sesion);
    const pagina = await contexto.newPage();
    const errores = [];
    pagina.on('pageerror', (e) => errores.push(e.message));
    const respuestas = [];
    contexto.on('response', (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith('/api/')) respuestas.push({ metodo: r.request().method(), ruta: u.pathname, status: r.status() });
    });
    if (ruta) await pagina.goto(estado.url + ruta);
    return { contexto, pagina, token: sesion.accessToken, respuestas, errores };
  }

  const ficha = (dni) => estado.db.unaFila(
    `SELECT opcion_politica, observacion, telefono, version, actualizado_por,
            es_nuevo_votante, recibe_ayuda_social, es_empleado_municipal, esta_fallecido
       FROM padron.relevamientos WHERE dni = $1`, [dni],
  );

  return { estado, iniciar, cerrar, nuevoUsuario, pedir, login, abrir, ficha, CLAVE };
}

// ---------------------------------------------------------------- pantalla del padron

/** Abre el listado filtrado por DNI (el enlace que usa el mapa) y espera la ficha. */
async function abrirFicha(pagina, url, dni) {
  await pagina.goto(`${url}/index.html?dni=${dni}`);
  await pagina.locator('#panel-votante').waitFor();
}

async function filtrarPorDni(pagina, dni) {
  await pagina.locator('tr[data-dni]').first().waitFor();
  await pagina.locator('#filtro-busqueda').fill(dni);
  await pagina.locator('#filtro-busqueda').press('Enter');
  await pagina.waitForFunction((d) => {
    const filas = [...document.querySelectorAll('tr[data-dni]')];
    return filas.length === 1 && filas[0].dataset.dni === d;
  }, dni);
}

const radio = (pagina, dni, codigo) => pagina.locator(`tr[data-dni="${dni}"] label.radio-label:has(input[value="${codigo}"])`);
const marcado = (pagina, dni, codigo) => pagina.locator(`tr[data-dni="${dni}"] input[value="${codigo}"]`).isChecked();
const aviso = (pagina, texto) => pagina.locator('.aviso-texto', { hasText: texto });

const guardarFicha = (pagina) => pagina.locator('#panel-guardar').click();

/** Espera una condicion sin fijar un tiempo de sueño. */
async function hasta(condicion, { ms = 8000, que = 'la condicion' } = {}) {
  const limite = Date.now() + ms;
  for (;;) {
    if (await condicion()) return;
    if (Date.now() > limite) throw new Error(`No se cumplio ${que} en ${ms} ms`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  src, prepararEntorno, abrirFicha, filtrarPorDni, radio, marcado, aviso, guardarFicha, hasta, dormir,
};
