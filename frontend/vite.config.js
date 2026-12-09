// Configuración de Vite para el frontend en React.
// El puerto 5173 es el que el backend autoriza en ORIGEN_FRONTEND (CORS).

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
