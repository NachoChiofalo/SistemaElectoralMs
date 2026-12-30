---
description: "Auditoría de seguridad y privacidad."
argument-hint: "[zona]"
---

Corré `npm audit --omit=dev` y usá el agente `auditor-seguridad` sobre `$ARGUMENTS` (todo si está vacío), pasándole la salida. Nada contra producción. El repositorio es público: antes de confirmar un hallazgo de seguridad, avisá qué expondría.
