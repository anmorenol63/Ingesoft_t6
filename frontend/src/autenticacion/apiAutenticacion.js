// Comunicación con la API de autenticación (docs/api/openapi.yaml).
// Envía POST /api/autenticacion/login y devuelve siempre un objeto con codigo y mensaje,
// para que la pantalla decida qué mostrar según el codigo.

import { URL_API } from '../configuracion.js';

// Códigos propios del frontend, cuando no hay una respuesta válida del backend.
export const CODIGO_SIN_CONEXION = 'SIN_CONEXION';
const MENSAJE_SIN_CONEXION = 'No hay conexión con el servidor. Intente nuevamente';
const CODIGO_ERROR_INTERNO = 'ERROR_INTERNO';
const MENSAJE_ERROR_INTERNO = 'No fue posible procesar la solicitud. Intente nuevamente';

/**
 * @param {{ nombreUsuario: string, credencial: string }} datos
 * @returns {Promise<{ estadoHttp: number|null, codigo: string, mensaje: string, usuario?: object }>}
 */
export async function iniciarSesion({ nombreUsuario, credencial }) {
  let respuesta;
  try {
    respuesta = await fetch(URL_API + '/api/autenticacion/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombreUsuario, credencial }),
    });
  } catch {
    // El backend está apagado, no hay red o el navegador bloqueó la solicitud.
    return { estadoHttp: null, codigo: CODIGO_SIN_CONEXION, mensaje: MENSAJE_SIN_CONEXION };
  }

  let cuerpo;
  try {
    cuerpo = await respuesta.json();
  } catch {
    cuerpo = null;
  }

  // Toda respuesta del contrato trae codigo y mensaje; si no, se trata como error interno.
  if (!cuerpo || typeof cuerpo.codigo !== 'string' || typeof cuerpo.mensaje !== 'string') {
    return { estadoHttp: respuesta.status, codigo: CODIGO_ERROR_INTERNO, mensaje: MENSAJE_ERROR_INTERNO };
  }

  return {
    estadoHttp: respuesta.status,
    codigo: cuerpo.codigo,
    mensaje: cuerpo.mensaje,
    usuario: cuerpo.usuario,
  };
}
