# FitMesh

Plataforma para reemplazar el envío manual de rutinas por WhatsApp: los entrenadores crean, asignan y monitorean planes; los atletas ven y completan sus rutinas.

- **Panel web** para entrenadores (y superadmin).
- **PWA** para atletas (misma app `apps/web`, rutas por rol).
- **API REST** (Express) + base relacional (SQLite en desarrollo).

## Estructura

```
apps/
  api/   Backend REST (routes -> controllers -> services -> models)
  web/   Front único: /entrenador/*, /atleta/* (PWA solo para atleta)
docs/    Especificación, decisiones, modelo de datos, API
```

## Puesta en marcha

```bash
npm install                       # desde la raíz
cp .env.example apps/api/.env     # en Windows: copy .env.example apps\api\.env
npm run migrate                   # crea las tablas
npm run seed                      # datos de prueba
npm run api                       # http://localhost:3000/api/health
```

## Flujo de trabajo

- `main` siempre estable; ramas cortas `feat/<area>-<descripcion>`.
- Pull request revisado por otra persona antes de mergear.
- Nunca subir `.env` (solo `.env.example`).

## Documentación

Ver `docs/`. Las decisiones de diseño ya tomadas están en `docs/decisiones.md`.
