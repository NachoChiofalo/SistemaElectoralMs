# Padrón y relevamiento

## Importar ✅
- CSV con `DNI, AÑO NAC, APELLIDO, NOMBRE, DOMICILIO, TIPO_EJEMPL, CIRCUITO, S`. Acepta UTF-8 o
  Windows-1252.
- Se descartan (y se cuentan) las filas sin DNI, nombre, apellido o año válido (1900 al actual), o
  con un campo más largo que su columna.
- Un DNI existente se actualiza; los relevamientos no se tocan.
- Todo o nada, una importación a la vez (la segunda recibe 409). Máximo 25 MB.
- Requiere `padron.edit`.

## Alta manual ✅
DNI de 7 u 8 dígitos, nombre, apellido y año de nacimiento obligatorios. DNI repetido: 409.

## Buscar ✅
Paginado de 50 (máximo 500). Búsqueda por palabras en DNI, nombre y apellido; por palabras del
domicilio; por inicial del apellido (sin distinguir tildes; la Ñ es propia); por circuito, sexo,
opción política o sin relevar.

## Relevar ✅
- La opción política se cambia desde la tabla; teléfono, observación y condiciones, en el panel
  lateral.
- Las reglas de escritura están en [multiusuario](multiusuario.md).
- Sin relevamiento, la ficha muestra la opción neutra.

## Condiciones especiales ✅
Nuevo votante, fallecido, empleado municipal, ayuda social y observaciones. Se guardan las cuatro
juntas y se pueden limpiar.

## Opciones políticas ✅
El administrador las crea, edita (etiqueta, color 1–8, orden) y borra desde Configuración (R-10).
Código de hasta 20 caracteres, etiqueta de hasta 50. ⏳ quién las define en un alta (P9).

## Exportar ✅
CSV del padrón completo o solo relevados, solo administrador (R-14). Queda auditado.
