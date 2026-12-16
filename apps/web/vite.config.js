/** @fileoverview Configuración de Vite: plugins de React y Tailwind, puertos y proxy hacia la API. */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Configuración de Vite. */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Todo lo que empiece con /api se reenvía a la API de Express
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  // npm run preview sirve la versión compilada (la única donde corre el service worker)
  preview: {
    port: 4173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
