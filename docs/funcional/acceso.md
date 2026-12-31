# Acceso y auditoría

## Sesión ✅
- Login con usuario y contraseña. Usuario sin distinguir mayúsculas. El mensaje de error no revela
  si el usuario existe. Un usuario inactivo no entra, y solo con la clave correcta se entera de que
  está inactivo.
- **Una sesión por cuenta:** un login nuevo cierra la anterior (R-04).
- Se cierra por inactividad (30 minutos por defecto, configurable) y ya no se puede renovar: hay que
  volver a entrar.
- Cambiar o resetear la clave cierra la sesión abierta, también la propia.
- El token se renueva con un refresh token de un solo uso.
- Cerrar sesión funciona aunque el token haya vencido.
- Cerrar sesión desde una sesión ya reemplazada por otro login no cierra la nueva (R-04).
- Intentos fallidos de login limitados por IP y usuario (10 por ventana de 15 minutos, por defecto).

## Usuarios ✅
- El administrador crea, edita, activa, desactiva y resetea contraseñas. No puede desactivarse a sí
  mismo.
- Contraseña de 8 caracteres como mínimo y 72 bytes como máximo.
- Cambiar rol, estado o contraseña se aplica en el próximo pedido.
- Cada persona edita su nombre, correo y contraseña.

## Permisos ✅
Tres roles; tabla en [API y datos](../claude-context/06-api-y-datos.md#permisos). Mapa, listas,
comicio, fiscales, usuarios, auditoría y configuración son hoy del administrador. Exportar es solo
del administrador (R-14). El teléfono relevado se ve con `padron.view`: un rol futuro de solo
lectura obliga a revisarlo.

## Auditoría ✅
- Se registran login (también fallido), logout, renovación, cambios de usuarios, padrón,
  relevamientos, importaciones, exportaciones (también las que se cortan, marcadas como
  incompletas) y ABM de elección: quién, qué, cuándo, IP y valores.
- Solo inserción: la base rechaza modificar o borrar (R-19). ⏳ aplicado en producción (P5).
- Fallar al auditar no hace fallar la operación. ✅ (según `docs/tecnico/agregar-modulo.md`)
- La consulta se filtra por usuario, operación, entidad y fechas; máximo 200 por página.
