/**
 * Exportacion del padron y los relevamientos a CSV.
 *
 * La version anterior traia TODAS las filas a un array, construia el CSV completo como
 * un string en memoria y recien despues lo mandaba. Para el padron entero eso son dos
 * copias completas del dataset en el heap antes de escribir el primer byte.
 *
 * Aca las filas se leen por lotes con paginacion keyset y se escriben a la respuesta a
 * medida que llegan. La memoria queda acotada al tamano del lote, y el navegador
 * empieza a recibir el archivo enseguida.
 */

const TAMANO_LOTE = 2000;

const ENCABEZADOS = [
  'DNI', 'Apellido', 'Nombre', 'Anio Nacimiento', 'Domicilio',
  'Tipo Ejemplar', 'Circuito', 'Sexo', 'Edad',
  'Opcion Politica', 'Observacion', 'Fecha Relevamiento',
  'Fecha Modificacion', 'Es Nuevo Votante', 'Esta Fallecido',
  'Es Empleado Municipal', 'Recibe Ayuda Social',
  'Observaciones Detalle', 'Fecha Detalle', 'Telefono',
];

function escapar(valor) {
  if (valor === null || valor === undefined) return '';
  let texto = String(valor);
  // Una celda que empieza con = + - @ (o tab/CR) la interpreta Excel como formula: un
  // apellido u observacion cargados a mano podrian ejecutar algo al abrir el CSV
  // (BE-020). Se antepone una comilla simple, salvo que sea un numero o telefono, que
  // no puede contener una formula util y que no hay que alterar.
  if (/^[=+\-@\t\r]/.test(texto) && !/^[+-]?[\d\s().-]+$/.test(texto)) texto = `'${texto}`;
  if (/[",\n\r]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`;
  return texto;
}

function fecha(valor) {
  return valor ? new Date(valor).toISOString() : '';
}

function siNo(valor) {
  return valor ? 'Si' : 'No';
}

function aLinea(fila) {
  return [
    fila.dni, fila.apellido, fila.nombre, fila.anio_nac, fila.domicilio,
    fila.tipo_ejemplar, fila.circuito, fila.sexo, fila.edad,
    fila.opcion_politica, fila.observacion, fecha(fila.fecha_relevamiento),
    fecha(fila.fecha_modificacion), siNo(fila.es_nuevo_votante), siNo(fila.esta_fallecido),
    siNo(fila.es_empleado_municipal), siNo(fila.recibe_ayuda_social),
    fila.observaciones_detalle, fecha(fila.fecha_detalle), fila.telefono,
  ].map(escapar).join(',');
}

/**
 * Escribe el CSV en la respuesta.
 *
 * @param {boolean} soloRelevados  true exporta solo votantes con relevamiento.
 * @param {{filas: number}} [progreso]  filas enviadas hasta ahora; sirve para auditar una
 *   exportacion que no llega a terminar (QA-017).
 * @returns {Promise<number>} cantidad de filas escritas.
 */
async function exportar(db, res, soloRelevados, progreso = { filas: 0 }) {
  const join = soloRelevados ? 'INNER JOIN' : 'LEFT JOIN';

  // El BOM es lo que hace que Excel en Windows abra el archivo en UTF-8 y muestre
  // bien los apellidos con acentos.
  res.write('﻿');
  res.write(`${ENCABEZADOS.join(',')}\n`);

  let escritas = 0;
  try {
    escritas = await escribirLotes(db, res, join, progreso);
  } catch (error) {
    // Los headers y parte del CSV ya salieron: no se puede responder con un JSON de
    // error. Cortar la conexion es la unica forma de que el cliente se entere de que el
    // archivo quedo incompleto, en vez de guardar un CSV truncado como si estuviera bien
    // (BE-008).
    res.destroy(error);
    throw error;
  }

  res.end();
  return escritas;
}

/** Espera a que se vacie el socket, o a que el cliente lo cierre: sin eso quedaba colgada. */
function esperarSalida(res) {
  return new Promise((resolve) => {
    const seguir = () => {
      res.removeListener?.('drain', seguir);
      res.removeListener?.('close', seguir);
      resolve();
    };
    res.once('drain', seguir);
    res.once('close', seguir);
  });
}

async function escribirLotes(db, res, join, progreso) {
  let escritas = 0;
  // Cursor keyset: (apellido, nombre, dni) es unico porque dni es la clave primaria.
  // Con OFFSET, la ultima pagina obligaria a Postgres a recorrer toda la tabla.
  let cursor = null;

  for (;;) {
    if (res.destroyed) throw new Error('El cliente corto la descarga');

    const condicion = cursor
      ? 'WHERE (v.apellido, v.nombre, v.dni) > ($1, $2, $3)'
      : '';
    const params = cursor ? [cursor.apellido, cursor.nombre, cursor.dni] : [];

    const filas = await db.filas(
      `SELECT v.dni, v.apellido, v.nombre, v.anio_nac, v.domicilio,
              v.tipo_ejemplar, v.circuito, v.sexo, v.edad,
              r.opcion_politica, r.observacion, r.fecha_relevamiento,
              r.fecha_modificacion, r.es_nuevo_votante, r.esta_fallecido,
              r.es_empleado_municipal, r.recibe_ayuda_social,
              r.observaciones_detalle, r.fecha_detalle, r.telefono
       FROM padron.votantes v
       ${join} padron.relevamientos r ON v.dni = r.dni
       ${condicion}
       ORDER BY v.apellido, v.nombre, v.dni
       LIMIT ${TAMANO_LOTE}`,
      params,
    );

    if (filas.length === 0) break;

    const lote = filas.map(aLinea).join('\n');

    // Si el socket esta lleno, esperar a que se vacie antes de leer el proximo lote.
    const hayLugar = res.write(`${lote}\n`);
    escritas += filas.length;
    progreso.filas = escritas;
    if (!hayLugar) await esperarSalida(res);

    const ultima = filas[filas.length - 1];
    cursor = { apellido: ultima.apellido, nombre: ultima.nombre, dni: ultima.dni };

    if (filas.length < TAMANO_LOTE) break;
  }

  return escritas;
}

module.exports = { exportar, ENCABEZADOS, escapar, aLinea };
