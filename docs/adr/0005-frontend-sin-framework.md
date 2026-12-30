# 0005 — Frontend sin framework, build ni terceros

**Estado:** aceptada. Registrada después; razones tomadas de `CLAUDE.md`, del backlog y del
documento de frontend.

## Contexto
Servidor chico; las pantallas pedían recursos a tres orígenes (~450 KB en la más pesada).

## Decisión
JavaScript plano servido tal cual. Sin React/Vue/Svelte ni Tailwind. Nada de CDN: iconos,
tipografías y gráficos propios o generados por `build:assets`, cuya salida se versiona.

## Consecuencias
No hay paso de compilación, pero sí de generación de assets, y olvidarlo deja versiones viejas en
caché (hay un test). Los componentes grandes son archivos grandes sin cobertura medida.
