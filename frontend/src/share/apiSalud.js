// Comprobación de que el frontend llega al backend (GET /api/salud).
// No forma parte de RF-03; sirve para revisar la conexión y CORS.

import { URL_API } from '../configuracion.js';

/**
 * @returns {Promise<boolean>} true si el backend respondió { estado: 'activo' }.
 */
export async function consultarSaludBackend() {
  try {
    const respuesta = await fetch(URL_API + '/api/salud');
    if (!respuesta.ok) {
      return false;
    }
    const cuerpo = await respuesta.json();
    return cuerpo.estado === 'activo';
  } catch {
    return false;
  }
}
