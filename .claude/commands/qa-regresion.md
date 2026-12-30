---
description: "Corre la regresión completa y consolida los hallazgos."
---

1. Corré `npm test`; con una base local descartable, también con `DATABASE_URL_TEST`.
2. `npm run build:assets` seguido de `git status --short public/`: tiene que quedar sin cambios. Si cambia algo, informalo y no lo confirmes por tu cuenta.
3. Con la aplicación levantada contra la base descartable: `verificar-frontend.js`, `verificar-componentes.js`, `verificar-mapa.js` y las pruebas de `test/e2e/`.
4. Consolidá en `docs/qa/hallazgos.md`: sin duplicados, con estado y severidad propuesta.
5. Informe en `docs/qa/informes/AAAA-MM-DD.md`: qué se corrió, resultado, qué quedó sin correr.

No corrijas código ni toques tests existentes.
