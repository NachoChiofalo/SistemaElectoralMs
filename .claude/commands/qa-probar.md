---
description: "Escribe y ejecuta tests para un alcance (ID de escenario, zona o historia)."
argument-hint: <alcance>
---

Alcance: `$ARGUMENTS`. Si está vacío, pedilo. Si no hay `docs/qa/matriz.md`, corré antes `/qa-matriz`.

Repartí: servicio, SQL y API a `tester-backend`; pantallas y flujos a `tester-frontend`. Solo contra una base local descartable. Al terminar, informá ejecutados, pasados, fallos conocidos con su hallazgo y lo que no se pudo correr.
