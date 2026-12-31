/**
 * Gestion de usuarios: perfil propio y ABM para administradores.
 *
 * Cada operacion que cambia rol, estado o contrasena invalida la cache de sesion del
 * usuario afectado, para que el cambio tenga efecto en el proximo request y no dentro
 * de un TTL.
 */

const bcrypt = require('bcryptjs');
const sesiones = require('../../core/security/sessions');
const { errores } = require('../../core/errors');
const { COSTO_BCRYPT } = require('./service');

// El formulario del web-admin (UsuariosComponent.js) valida el mismo minimo: tienen que
// subir juntos, o el servidor rechaza algo que la pantalla dio por bueno.
//
// El maximo es el de bcrypt: ignora todo lo que pasa de 72 bytes, asi que una clave mas
// larga no es mas fuerte, y sin tope un cuerpo gigante es CPU gratis para quien lo mande
// (G8, BE-018/BE-019).
const LARGO_MINIMO_PASSWORD = 8;
const LARGO_MAXIMO_PASSWORD = 72;

class UsersService {
  constructor(repositorio, auditoria) {
    this.repo = repositorio;
    this.auditoria = auditoria;
  }

  async porId(userId) {
    const usuario = await this.repo.porId(userId);
    if (!usuario) throw errores.noEncontrado('Usuario no encontrado');
    return usuario;
  }

  todos() {
    return this.repo.todos();
  }

  roles() {
    return this.repo.roles();
  }

  /** `undefined` o `null` dejan el campo como esta. */
  async actualizarPerfil(userId, { nombre_completo, email }, req) {
    validarTexto('nombre_completo', nombre_completo, { obligatorio: true });
    validarTexto('email', email);

    const previo = await this.repo.porId(userId);
    const usuario = await this.repo.actualizarPerfil(userId, { nombre_completo, email });
    if (!usuario) throw errores.noEncontrado('Usuario no encontrado');

    await this.auditoria.registrarDeRequest(req, {
      operacion: 'MODIFICAR',
      entidad: 'USUARIO',
      entidad_id: userId,
      datos_anteriores: { nombre_completo: previo?.nombre_completo, email: previo?.email },
      datos_nuevos: { nombre_completo: usuario.nombre_completo, email: usuario.email },
      detalles: 'Edicion del perfil propio',
    });
    return usuario;
  }

  async crear({ username: usernameCrudo, password, nombre_completo, email, rol }, req) {
    validarPassword(password);
    // Sin espacios en los bordes; las mayusculas se conservan, la comparacion no las distingue (BE-040).
    const username = typeof usernameCrudo === 'string' ? usernameCrudo.trim() : usernameCrudo;

    if (await this.repo.existeUsername(username)) {
      throw errores.conflicto('El username ya existe');
    }

    const rolFila = await this.repo.rolPorNombre(rol);
    if (!rolFila) throw errores.solicitudInvalida(`El rol '${rol}' no existe`);

    const nuevo = await this.repo.crearUsuario({
      username,
      passwordHash: await bcrypt.hash(password, COSTO_BCRYPT),
      nombre_completo,
      email,
      rolId: rolFila.id,
    });

    nuevo.rol = rol;

    await this.auditoria.registrarDeRequest(req, {
      operacion: 'CREAR',
      entidad: 'USUARIO',
      entidad_id: nuevo.id,
      datos_nuevos: { username, nombre_completo, email, rol },
      detalles: `Usuario '${username}' creado con rol ${rol}`,
    });

    return nuevo;
  }

  async actualizar(userId, { nombre_completo, email, rol, activo }, req) {
    const previo = await this.repo.porId(userId);
    if (!previo) throw errores.noEncontrado('Usuario no encontrado');

    let rolId;
    if (rol) {
      const rolFila = await this.repo.rolPorNombre(rol);
      if (!rolFila) throw errores.solicitudInvalida(`El rol '${rol}' no existe`);
      rolId = rolFila.id;
    }

    const actualizado = await this.repo.actualizarUsuario(userId, { nombre_completo, email, rolId, activo });
    if (!actualizado) throw errores.noEncontrado('Usuario no encontrado');

    // El rol viaja dentro del token: hasta que el usuario renueve sesion seguiria con
    // los permisos viejos. Invalidar la cache fuerza la revalidacion inmediata.
    sesiones.invalidarUsuario(userId);

    await this.auditoria.registrarDeRequest(req, {
      operacion: 'MODIFICAR',
      entidad: 'USUARIO',
      entidad_id: userId,
      datos_anteriores: { nombre_completo: previo.nombre_completo, email: previo.email, rol: previo.rol, activo: previo.activo },
      datos_nuevos: { nombre_completo, email, rol, activo },
      detalles: `Usuario '${previo.username}' modificado`,
    });

    return actualizado;
  }

  async cambiarEstado(userId, activo, req) {
    const usuario = await this.repo.cambiarEstado(userId, activo);
    if (!usuario) throw errores.noEncontrado('Usuario no encontrado');

    // Desactivar a alguien tiene que echarlo ya, no cuando venza su token.
    sesiones.invalidarUsuario(userId);

    await this.auditoria.registrarDeRequest(req, {
      operacion: activo ? 'ACTIVAR' : 'DESACTIVAR',
      entidad: 'USUARIO',
      entidad_id: userId,
      datos_nuevos: { activo },
      detalles: `Usuario '${usuario.username}' ${activo ? 'activado' : 'desactivado'}`,
    });

    return usuario;
  }

  async cambiarPasswordPropia(userId, passwordActual, passwordNueva, req) {
    validarPassword(passwordNueva);

    const fila = await this.repo.hashPorId(userId);
    if (!fila) throw errores.noEncontrado('Usuario no encontrado');

    if (!await bcrypt.compare(passwordActual, fila.password_hash)) {
      throw errores.noAutenticado('Contrasena actual incorrecta');
    }

    await this.repo.cambiarPassword(userId, await bcrypt.hash(passwordNueva, COSTO_BCRYPT));
    sesiones.invalidarUsuario(userId);

    await this.auditoria.registrarDeRequest(req, {
      operacion: 'MODIFICAR',
      entidad: 'USUARIO',
      entidad_id: userId,
      detalles: 'Cambio de contrasena propio',
    });
  }

  async resetearPassword(userId, passwordNueva, req) {
    validarPassword(passwordNueva);

    const actualizado = await this.repo.cambiarPassword(userId, await bcrypt.hash(passwordNueva, COSTO_BCRYPT));
    if (!actualizado) throw errores.noEncontrado('Usuario no encontrado');

    sesiones.invalidarUsuario(userId);

    await this.auditoria.registrarDeRequest(req, {
      operacion: 'MODIFICAR',
      entidad: 'USUARIO',
      entidad_id: userId,
      detalles: 'Contrasena reseteada por un administrador',
    });
  }
}

/** Las dos columnas admiten 100 caracteres. */
function validarTexto(campo, valor, { obligatorio = false } = {}) {
  if (valor === undefined || valor === null) return;
  if (typeof valor !== 'string' || valor.length > 100 || (obligatorio && !valor.trim())) {
    throw errores.solicitudInvalida(`El campo ${campo} no es valido`);
  }
}

function validarPassword(password) {
  if (!password || password.length < LARGO_MINIMO_PASSWORD) {
    throw errores.solicitudInvalida(`La contrasena debe tener al menos ${LARGO_MINIMO_PASSWORD} caracteres`);
  }
  if (Buffer.byteLength(password, 'utf8') > LARGO_MAXIMO_PASSWORD) {
    throw errores.solicitudInvalida(`La contrasena no puede superar los ${LARGO_MAXIMO_PASSWORD} bytes`);
  }
}

module.exports = { UsersService, LARGO_MINIMO_PASSWORD, LARGO_MAXIMO_PASSWORD };
