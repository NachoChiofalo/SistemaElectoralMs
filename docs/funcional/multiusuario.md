# Varias personas sobre el mismo padrón

Qué garantiza el sistema. El mecanismo está en [concurrencia](../tecnico/concurrencia.md) y la
decisión en el [ADR 0004](../adr/0004-escritura-parcial-y-version.md). ✅

## Garantías

- Quien carga un campo no reescribe los demás (R-11).
- Si dos personas editan la misma ficha, la segunda recibe un aviso y decide (R-12).
- El panel muestra quién editó por última vez y relee la ficha al abrirse.
- La tabla marca cada 30 segundos las filas que otra persona cambió, sin redibujarlas, sin marcar
  las propias y sin consultar con la pestaña en segundo plano.

## Qué ve la persona cuando hay conflicto

El panel **no se cierra**. Lo que escribió sigue en los campos, y abajo aparece lo que hay
en el servidor con quién lo puso, más dos botones: *Guardar lo mío igual* o *Quedarme con
lo del servidor*.

**Nadie mergea dos textos automáticamente.** Concatenarlos inventaría contenido que no
escribió ninguno de los dos. Ante un conflicto decide una persona.

Lo mismo desde la tabla: cambiar la opción política manda la versión del listado, y si
alguien ya la marcó, avisa y recarga en vez de pisar.

La regla que hay que sostener al tocar esta UI: **lo que la persona escribió no se pierde
por ningún camino del 409.**

---

## Qué NO cubre

Decirlo es parte de que el diseño sea usable.

**Las condiciones especiales no llevan versión.** `POST /detalle-votante` no la chequea ni
la mueve. Dos razones: el panel guarda la ficha con dos requests seguidos contra la misma
fila, así que si este moviera la versión el segundo chocaría contra sí mismo; y la versión
cubre lo que se escribe a mano y duele perder —opción política, observación, teléfono—,
mientras que cuatro casillas se ven enteras en pantalla y el panel relee al abrirse.

**Dos dispositivos de la misma persona no conviven.** `active_sessions` tiene `user_id`
como clave primaria: entrar desde el celular cierra la sesión de la computadora. Es
deliberado y no se cambia; la cuenta es personal.

**Una sola instancia.** La caché de sesión de `core/security/sessions.js` y
`CacheResultados` son locales al proceso, **y eso es lo que las hace correctas**. Con dos
instancias hace falta Redis (ítem 010). Multiusuario no es multi-instancia: un proceso
Node atiende de sobra a las decenas de personas de esta elección.

**No hay señal de presencia** ("Juan tiene esta ficha abierta"). El 409 evita la pérdida,
pero avisa recién al guardar. Es el ítem 014, y se decide con datos: cada conflicto se
loguea con los dos usuarios (`logger.info`, que es dominio esperado y no falla), así que
después de una semana de uso se sabe si pasan dos veces por semana o veinte por día.

---

## Verificarlo a mano

Con dos navegadores
distintos y dos usuarios:

1. Abrir la misma ficha en los dos.
2. En A: cambiar la observación y guardar.
3. En B: cambiar la observación y guardar → **409**, el panel no se cierra, se ve lo de A
   con su nombre, y lo que B escribió sigue en el campo.
4. En B elegir *Guardar lo mío igual* → entra, y la versión queda en la siguiente.
5. Sin recargar B, esperar 30 s después de un cambio de A en otra fila → esa fila queda
   marcada, y **nada de lo que B esté tipeando se pierde**.

Y el caso que fallaba con un solo usuario: abrir una ficha, cargar teléfono **y**
observación juntos, guardar, recargar. Los dos valores tienen que estar.

---

