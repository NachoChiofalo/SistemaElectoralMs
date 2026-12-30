/**
 * Escritura parcial (R-11) y version (R-12) contra PostgreSQL real, por HTTP:
 * PAD-14 a PAD-21 y PAD-31. Ademas ACC-14 (exportar) y PAD-47 / QA-002.
 *
 * Reglas: docs/funcional/multiusuario.md y docs/tecnico/concurrencia.md.
 */

const { prepararBase, arrancarConBase } = require('./ayuda');

process.env.RATE_LIMIT_ENABLED = 'false';

const base = prepararBase('relev');

const test = require('node:test');
const assert = require('node:assert/strict');

test('relevamientos contra Postgres real', { skip: !base && 'requiere DATABASE_URL_TEST' }, async (t) => {
  const app = await arrancarConBase(base);
  t.after(app.cerrar);
  const { db, pedir, crearUsuario, entrar } = app;

  await crearUsuario('admin', 'administrador');
  await crearUsuario('ana', 'encargado_relevamiento');
  await crearUsuario('juan', 'encargado_relevamiento');
  const admin = await entrar('admin');
  const ana = await entrar('ana');
  const juan = await entrar('juan');

  const [opcionA, opcionB] = (await db.filas(
    'SELECT codigo FROM padron.opciones_politicas WHERE NOT es_neutra ORDER BY orden, codigo',
  )).map((f) => f.codigo);
  assert.ok(opcionA && opcionB, 'la instancia tiene al menos dos opciones no neutras');

  let siguiente = 30000000;
  async function votante() {
    const dni = String(siguiente += 1);
    await db.query(
      "INSERT INTO padron.votantes (dni, anio_nac, apellido, nombre) VALUES ($1, 1980, 'QA', 'Sintetico')", [dni],
    );
    return dni;
  }

  const fila = (dni) => db.unaFila('SELECT * FROM padron.relevamientos WHERE dni = $1', [dni]);
  const escribir = (token, dni, body) => pedir('PUT', `/api/padron/relevamientos/${dni}`, { token, body });
  const campos = (f) => ({
    opcion_politica: f.opcion_politica, observacion: f.observacion, telefono: f.telefono, version: f.version,
  });
  const INICIAL = { opcionPolitica: opcionA, observacion: 'observacion original', telefono: '3511111111' };

  /** Votante con una ficha completa en version 1, escrita por ana. */
  async function conFicha() {
    const dni = await votante();
    assert.equal((await escribir(ana, dni, { ...INICIAL, version: 0 })).status, 200);
    assert.equal((await fila(dni)).version, 1);
    return dni;
  }

  await t.test('PAD-14: escribir un solo campo no toca los otros (R-11)', async () => {
    const dni = await conFicha();
    const esperado = campos(await fila(dni));

    const cambios = [
      ['telefono', 'telefono', '3522222222'],
      ['observacion', 'observacion', 'nueva'],
      ['opcionPolitica', 'opcion_politica', opcionB],
    ];
    for (const [clave, columna, valor] of cambios) {
      const res = await escribir(juan, dni, { [clave]: valor, version: esperado.version });
      assert.equal(res.status, 200, clave);
      esperado[columna] = valor;
      esperado.version += 1;
      assert.deepEqual(campos(await fila(dni)), esperado, `despues de escribir solo ${clave}`);
    }
  });

  await t.test('PAD-15: la cadena vacia vacia el campo y deja los otros (R-11)', async () => {
    for (const clave of ['observacion', 'telefono']) {
      const dni = await conFicha();
      const antes = campos(await fila(dni));

      assert.equal((await escribir(ana, dni, { [clave]: '', version: 1 })).status, 200);
      assert.deepEqual(campos(await fila(dni)), { ...antes, [clave]: '', version: 2 });
    }
  });

  await t.test('PAD-16: sin version es 400 y no se escribe nada (R-12)', async () => {
    const dni = await conFicha();
    const antes = await fila(dni);
    assert.equal((await escribir(juan, dni, { observacion: 'a ciegas' })).status, 400);
    assert.deepEqual(await fila(dni), antes);

    const sinFicha = await votante();
    assert.equal((await escribir(juan, sinFicha, { observacion: 'a ciegas' })).status, 400);
    assert.equal(await fila(sinFicha), null, 'tampoco se crea la ficha');
  });

  await t.test('PAD-17: con version vieja es 409 con estado y autor, y la fila no cambia (R-12)', async () => {
    const dni = await conFicha();
    assert.equal((await escribir(ana, dni, { observacion: 'de ana', version: 1 })).status, 200);
    const antes = await fila(dni);

    const res = await escribir(juan, dni, { observacion: 'de juan', telefono: '3533333333', version: 1 });

    assert.equal(res.status, 409);
    const { actual } = res.cuerpo.errors;
    assert.deepEqual(
      [actual.opcionPolitica, actual.observacion, actual.telefono, actual.actualizadoPor, actual.version],
      [opcionA, 'de ana', INICIAL.telefono, 'ana', 2],
    );
    assert.deepEqual(await fila(dni), antes, 'ni un campo, ni la fecha, ni la firma');
  });

  await t.test('PAD-18: con la version vigente se aplica y sube en 1', async () => {
    const dni = await conFicha();
    const res = await escribir(juan, dni, { observacion: 'de juan', version: 1 });

    assert.equal(res.status, 200);
    const despues = await fila(dni);
    assert.equal(despues.version, 2);
    assert.equal(despues.observacion, 'de juan');
    assert.equal(despues.actualizado_por_username, 'juan');
  });

  await t.test('PAD-19: version 0 cuando otra persona ya creo la ficha es 409', async () => {
    const dni = await conFicha();
    const antes = await fila(dni);
    assert.equal((await escribir(juan, dni, { observacion: 'de juan', version: 0 })).status, 409);
    assert.deepEqual(await fila(dni), antes);
  });

  /**
   * Retiene las escrituras de la tabla hasta que los dos pedidos esten esperando en la base.
   * Asi los dos ya leyeron el estado anterior: comprobar y escribir en dos pasos dejaria
   * entrar a ambos.
   */
  async function aLaVez(disparar) {
    const cliente = await db.conexion();
    let pedidos;
    try {
      await cliente.query('BEGIN');
      await cliente.query('LOCK TABLE padron.relevamientos IN EXCLUSIVE MODE');
      pedidos = disparar();
      const limite = Date.now() + 5000;
      for (;;) {
        const { n } = await db.unaFila(
          "SELECT COUNT(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
        );
        if (n >= 2) break;
        assert.ok(Date.now() < limite, 'los dos pedidos no llegaron a escribir a la vez');
        await new Promise((r) => setTimeout(r, 20));
      }
    } finally {
      await cliente.query('COMMIT');
      cliente.release();
    }
    return Promise.all(pedidos);
  }

  async function unoEntraYElOtroNo(dni, version) {
    const textos = ['de ana', 'de juan'];
    const respuestas = await aLaVez(() => [
      escribir(ana, dni, { observacion: textos[0], version }),
      escribir(juan, dni, { observacion: textos[1], version }),
    ]);

    assert.deepEqual(respuestas.map((r) => r.status).sort(), [200, 409]);
    const despues = await fila(dni);
    assert.equal(despues.observacion, textos[respuestas.findIndex((r) => r.status === 200)], 'queda la del 200');
    assert.equal(despues.version, version + 1);
  }

  await t.test('PAD-20: dos pedidos simultaneos con la misma version, uno 200 y otro 409', async () => {
    await unoEntraYElOtroNo(await conFicha(), 1);
  });

  await t.test('PAD-20: lo mismo al crear la ficha (version 0)', async () => {
    await unoEntraYElOtroNo(await votante(), 0);
  });

  await t.test('PAD-21: guardar el mismo valor es 200 y la fila no se mueve', async () => {
    const dni = await conFicha();
    const antes = await fila(dni);

    const res = await escribir(juan, dni, { ...INICIAL, version: 1 });

    assert.equal(res.status, 200);
    assert.deepEqual(await fila(dni), antes, 'misma version, firma y fecha');
  });

  await t.test('PAD-31: guardar condiciones no mueve la version ni cambia opcion, telefono u observacion', async () => {
    const dni = await conFicha();
    const antes = campos(await fila(dni));

    const res = await pedir('POST', '/api/padron/detalle-votante', {
      token: juan,
      body: {
        dni,
        condiciones: {
          esNuevoVotante: true, estaFallecido: false, esEmpleadoMunicipal: true, recibeAyudaSocial: true,
          observacionesDetalle: 'detalle',
        },
      },
    });

    assert.equal(res.status, 200);
    const despues = await fila(dni);
    assert.equal(despues.es_empleado_municipal, true, 'las condiciones si se guardaron');
    assert.equal(despues.observaciones_detalle, 'detalle');
    assert.deepEqual(campos(despues), antes);
    // Quien tenia la ficha abierta sigue pudiendo guardar con la version que leyo.
    assert.equal((await escribir(ana, dni, { observacion: 'despues', version: antes.version })).status, 200);
  });

  await t.test('ACC-14: el administrador exporta el padron y los relevamientos; el encargado no (R-14)', async () => {
    const conRelevamiento = await conFicha();
    const sinRelevamiento = await votante();

    for (const ruta of ['/api/padron/exportar-padron', '/api/padron/exportar-relevamientos']) {
      const res = await pedir('GET', ruta, { token: admin });
      assert.equal(res.status, 200, ruta);
      assert.match(res.headers.get('content-type'), /text\/csv/);
      assert.match(res.headers.get('content-disposition'), /attachment/);
      assert.ok(res.texto.includes(conRelevamiento), `${ruta} trae el dato`);
      assert.equal(res.texto.includes(sinRelevamiento), ruta.endsWith('padron'));

      const negado = await pedir('GET', ruta, { token: ana });
      assert.equal(negado.status, 403, ruta);
      assert.ok(!negado.texto.includes(conRelevamiento));
    }
  });

  await t.test('PAD-47 / QA-002: estado y health del padron responden con el estado', { todo: 'QA-002' }, async () => {
    const { n } = await db.unaFila('SELECT COUNT(*)::int AS n FROM padron.votantes');

    const estado = await pedir('GET', '/api/padron/estado', { token: ana });
    assert.equal(estado.status, 200, `estado: ${estado.texto}`);
    assert.equal(estado.cuerpo.success, true);
    assert.equal(estado.cuerpo.data.votantesCargados, n);

    const salud = await pedir('GET', '/api/padron/health', { token: ana });
    assert.equal(salud.status, 200);
    assert.equal(salud.cuerpo.votantesCargados, n);
  });
});
