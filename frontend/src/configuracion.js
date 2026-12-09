// Configuración del frontend.
// La dirección del backend se toma de frontend/.env (VITE_URL_API), no se escribe en el código.

const URL_API_POR_DEFECTO = 'http://localhost:3000';

export const URL_API = import.meta.env.VITE_URL_API || URL_API_POR_DEFECTO;
