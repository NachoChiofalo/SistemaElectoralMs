---
description: "Revisa los cambios pendientes y actualiza la documentación que corresponda. Correr antes de cada commit."
---

1. Mirá `git status` y `git diff` (incluidos los archivos sin seguimiento).
2. Decí qué documentos hay que actualizar y por qué:

| Si cambió… | Actualizar |
|---|---|
| Comportamiento | `docs/funcional/` y `docs/claude-context/` |
| Decisión técnica | un ADR y una línea en `04-decisiones.md` |
| API, permisos o datos | `06-api-y-datos.md` |
| Convención de carpeta | `src/CLAUDE.md` o `.claude/rules/frontend.md` |
| Variables o despliegue | `docs/tecnico/despliegue.md`, `.env.example` |
| Avance de una historia | **solo su fila** en `docs/gestion/plan-implementacion.md` |
| Supuesto sin confirmar | ⏳ y un `P#` en `05-pendientes.md` |

3. Hacé las ediciones mínimas. No inventes reglas, decisiones ni avances. No repitas una regla: enlazala.
4. Tareas: si hay herramienta conectada (Trello o Jira) y está aprobado usarla, reflejá la fila; si no, listá qué quedó sin actualizar y seguí. Nunca borres tickets.
5. No hagas commit ni push: informá qué editaste.
