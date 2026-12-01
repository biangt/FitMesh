# Contraseñas

## Reglas
Al crear la cuenta o restablecerla, la contraseña debe tener:
- al menos 8 caracteres (máximo 72),
- una mayúscula, una minúscula, un número y un carácter especial (`! ? @ # $ %`…).

Se escribe **dos veces** y las dos deben coincidir. La API valida todo (`apps/api/src/utils/password.js`); el formulario del front (`utils/password.js` y `components/NuevaContrasena.jsx`) solo guía con una lista de requisitos que se tildan. El botón "Crear cuenta" queda deshabilitado hasta que se cumplan.

> Los usuarios demo (`test1234`) **no cumplen** las reglas nuevas, pero pueden seguir entrando: las reglas se aplican al registrarse y al restablecer, no al iniciar sesión. Para cuentas nuevas de prueba usá, por ejemplo, `Test1234!`.

## Recuperar contraseña
1. En Login: "¿Olvidaste tu contraseña?" → `/olvide` → se escribe el email.
2. Llega un mail con un link a `/restablecer?token=...` (válido 1 hora, un solo uso; un pedido nuevo anula el anterior).
3. Se elige la contraseña nueva (dos veces) y llega un mail avisando que cambió.

API: `POST /api/auth/olvide` `{ email }` y `POST /api/auth/restablecer` `{ token, password, confirmarPassword }`. Tabla `reset_passwords` (migración 009).
