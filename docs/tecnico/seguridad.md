# Seguridad

- **Autenticación:** JWT verificado en proceso, sesión única, revocación e inactividad
  ([ADR 0003](../adr/0003-sesion-en-memoria.md)). Refresh token guardado como hash.
- **Autorización:** por permiso (`requirePermission`); los módulos declaran `requiresAuth: true`
  (el de `auth` protege ruta por ruta porque el login es público).
- **Contraseñas:** bcrypt costo 12, 8 caracteres a 72 bytes.
- **Límites:** global en `/api` (1000 por 15 min) y aparte en login; cuerpo de `/api/auth` 16 KB,
  resto 1 MB (`BODY_LIMIT`); CSV 25 MB.
- **CSP:** `script-src 'self'` sin `unsafe-inline`; `style-src` todavía lo permite.
- **XSS:** todo dato de usuario en una plantilla pasa por `escaparHtml`.
- **Base:** consultas parametrizadas; auditoría de solo inserción.
- **Logs:** el logger oculta credenciales; las rutas se registran sin la consulta ni el DNI.
- **Secretos:** solo en variables de entorno; `.env.example` los enumera.

Riesgos abiertos: P1 y P6 en [pendientes](../claude-context/05-pendientes.md). Hallazgos de la
revisión de código: [hallazgos](../qa/hallazgos.md#reverificación-2026-12-31).
