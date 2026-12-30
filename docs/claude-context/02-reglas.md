# Reglas

Gana sobre cualquier otro documento. Si el código contradice una regla, se anota en
[05-pendientes](05-pendientes.md) y decide una persona. Las reglas de implementación están en
[`src/CLAUDE.md`](../../src/CLAUDE.md) y [`.claude/rules/frontend.md`](../../.claude/rules/frontend.md).

## Inviolables

- **R-01 Producción.** No hay staging: `DATABASE_URL` es la base de producción. Nunca se prueba
  contra ella. Una migración o script que toque datos existentes se confirma antes de correr.
- **R-02 Secretos.** No se abren, muestran ni copian `.env`, claves ni configuraciones de producción.
- **R-03 Toda ruta de datos exige token.**
- **R-04 Cuenta personal.** Nunca compartida: la autoría (`actualizado_por`, auditoría) depende de
  eso. Un segundo login cierra el primero.
- **R-05 Frontend y backend.** Un cambio de servidor no obliga a editar `public/`; la excepción es
  una feature con UI nueva.
- **R-06 Base de datos.** PostgreSQL en Supabase; no se cambia.

## Negocio

| ID | Regla | Detalle |
|---|---|---|
| R-10 | Las opciones políticas son de cada instancia: ni el esquema ni el código nombran partidos. Un `codigo` no se renombra; una opción con relevamientos no se borra; la neutra no se borra ni lleva color; máximo 10 | [padrón](../funcional/padron.md) |
| R-11 | Una escritura de relevamiento manda solo los campos editados (ausente = no tocar, `""` = vaciar) | [multiusuario](../funcional/multiusuario.md) |
| R-12 | `version` es obligatoria al escribir un relevamiento; si no coincide es 409 y decide una persona, sin mezclar textos | [multiusuario](../funcional/multiusuario.md) |
| R-13 | Un fallecido sigue en el padrón (se lista, busca y exporta) pero no cuenta en ningún cálculo, salvo en su propio contador | [resultados](../funcional/resultados.md) |
| R-14 | Exportar el padrón o los relevamientos es solo del administrador | [acceso](../funcional/acceso.md) |
| R-15 | Mapa: una zona con menos relevados que el umbral (10 por defecto) devuelve solo totales y avance, desde el servidor | [mapa](../funcional/mapa.md) |
| R-16 | Mapa: un domicilio que no se resuelve queda pendiente con su motivo, nunca con un punto inventado | [mapa](../funcional/mapa.md) |
| R-17 | La lista de votantes de una manzana no muestra la opción política | [mapa](../funcional/mapa.md) |
| R-18 | Ninguna ruta del mapa hace geometría en vivo ni pide nada a terceros; el padrón no sale del servidor | [mapa](../funcional/mapa.md) |
| R-19 | La auditoría es de solo inserción | [acceso](../funcional/acceso.md) |
| R-20 | No se borran comicios ni mesas con votos cargados o fiscales asignados | [elección](../funcional/eleccion.md) |
| R-21 | Los rangos de padrón de las mesas de un comicio no se superponen | [elección](../funcional/eleccion.md) |
| R-22 | Una asignación de fiscal cae entre 08:00 y 18:00; una mesa no tiene dos fiscales a la vez y un fiscal no está en dos mesas a la vez | [elección](../funcional/eleccion.md) |
| R-23 | El fiscal es un registro de datos, sin cuenta de usuario | [elección](../funcional/eleccion.md) |
