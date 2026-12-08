import { interpretarRespuesta, RUTA_LOGIN } from './contratoAutenticacion.js';

const MENSAJES_POR_ESTADO = {
  400: 'Los datos enviados no son válidos.',
  401: 'Usuario o contraseña incorrectos.',
  423: 'Acceso bloqueado temporalmente.',
  500: 'El servidor no está disponible en este momento. Intenta nuevamente.',
  502: 'El servidor no está disponible en este momento. Intenta nuevamente.',
  503: 'No se pudo completar la operación. Intenta nuevamente.',
  504: 'El servidor tardó demasiado en responder. Intenta nuevamente.'
};

async function leerCuerpo(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export const ESTADO_TIEMPO_AGOTADO = 408;

export async function solicitar(ruta, { tiempoLimiteMs, ...opciones } = {}) {
  const controlador = tiempoLimiteMs ? new AbortController() : null;
  const temporizador = controlador ? setTimeout(() => controlador.abort(), tiempoLimiteMs) : null;
  let response;
  let data;
  try {
    response = await fetch(`/api${ruta}`, { credentials: 'same-origin', ...opciones,
      ...(controlador ? { signal: controlador.signal } : {}),
      headers: { 'Content-Type': 'application/json', ...opciones.headers } });
    data = await leerCuerpo(response);
    if (controlador?.signal.aborted) throw new Error('Tiempo agotado');
  } catch {
    const agotado = controlador?.signal.aborted;
    const error = new Error(agotado
      ? 'El servidor tardó demasiado en responder. Intenta nuevamente.'
      : 'No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.');
    Object.assign(error, { status: agotado ? ESTADO_TIEMPO_AGOTADO : 0, data: {} });
    throw error;
  } finally {
    clearTimeout(temporizador);
  }
  if (!response.ok) {
    const mensaje = data.mensaje || MENSAJES_POR_ESTADO[response.status] || 'No se pudo completar la solicitud.';
    const error = new Error(mensaje);
    Object.assign(error, { status: response.status, data });
    throw error;
  }
  return data;
}

export const TIEMPO_LIMITE_LOGIN_MS = 15000;

// SCRUM-70: enviarCredenciales ahora usa la ruta del contrato (RUTA_LOGIN, en
// contratoAutenticacion.js) y SIEMPRE devuelve un ResultadoAutenticacion, en vez de
// lanzar un error cuando el backend rechaza el intento. Un rechazo (401, 423, …)
// no es una falla del programa: es un resultado previsto del contrato. Así el
// formulario solo pregunta "¿qué tipo de resultado es?" y no maneja códigos HTTP.
// Los errores de comunicación (sin conexión, tiempo agotado) también se convierten
// en un resultado: tipo "conexion" o "servidor".
export async function enviarCredenciales({ nombreUsuario, credencial }) {
  try {
    const cuerpo = await solicitar(RUTA_LOGIN, {
      method: 'POST',
      tiempoLimiteMs: TIEMPO_LIMITE_LOGIN_MS,
      body: JSON.stringify({ nombreUsuario, credencial })
    });
    return interpretarRespuesta({ status: 200, cuerpo });
  } catch (error) {
    const resultado = interpretarRespuesta({ status: error.status ?? 0, cuerpo: error.data ?? {} });
    // solicitar() ya eligió el mensaje más claro para fallas sin cuerpo (sin
    // conexión, tiempo agotado, proxy); se conserva cuando el backend no envió uno.
    return error.data?.mensaje ? resultado : { ...resultado, mensaje: error.message };
  }
}
