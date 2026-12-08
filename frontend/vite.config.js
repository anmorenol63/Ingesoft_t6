import { defineConfig, loadEnv } from 'vite';

// SCRUM-68: Configuración de Vite.
// - El servidor de desarrollo corre en el puerto 5173.
// - Toda petición que empiece por /api se reenvía (proxy) al backend. Así el
//   navegador cree que habla con el mismo origen (localhost:5173) y no hace
//   falta configurar CORS en el backend.
// - La dirección del backend se lee de VITE_API_PROXY_TARGET (archivo .env).
//   Si no existe, se usa http://127.0.0.1:3001.
// - "test" configura Vitest con jsdom, un navegador simulado para las pruebas.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  return {
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3001' }
    },
    test: { environment: 'jsdom', restoreMocks: true }
  };
});
