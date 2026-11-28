# apps/web

Front único de FitMesh (React + Vite + Tailwind + React Router).

```bash
npm run web      # desde la raíz  ->  http://localhost:5173
```

Rutas por rol:

- `/login`
- `/entrenador/*` — panel del entrenador
- `/atleta/*` — vista del atleta (será la PWA)
- `/superadmin/*` — agrupaciones y cupos

Carpetas: `src/pages` (una por pantalla), `src/components`, `src/services` (llamadas a la API), `src/styles`.
El proxy de Vite reenvía `/api` a `http://localhost:3000`, así que desde el front se llama a `/api/...` sin preocuparse por CORS.
