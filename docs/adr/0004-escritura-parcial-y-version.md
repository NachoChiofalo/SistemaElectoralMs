# 0004 — Escritura parcial y concurrencia optimista

**Estado:** aceptada. En el código desde 2026-09-19 ([spec 012](../../specs/012-multiusuario/spec.md)).

## Contexto
Dos personas cargando se borraban datos y el servidor respondía 200: escrituras de reemplazo total,
lecturas previas para "preservar" campos, dos PUT en paralelo a la misma fila.

## Decisión
Solo se escriben los campos enviados. `relevamientos.version` es obligatoria y se comprueba en la
misma sentencia que escribe. Conflicto: 409 con el estado del servidor; no se mezclan textos. El
aviso de cambios ajenos es por consulta cada 30 s, no por WebSocket.

## Consecuencias
No hay escritura a ciegas. Las condiciones especiales quedan fuera (P15). Los demás módulos no
tienen control de versión (P13). Detalle en [concurrencia](../tecnico/concurrencia.md).
