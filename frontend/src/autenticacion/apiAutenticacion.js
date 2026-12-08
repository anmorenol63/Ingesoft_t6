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

// SCRUM-69: Función nueva. Antes, FormularioLogin armaba la petición HTTP del login
// (ruta, método, cuerpo y tiempo límite). Ahora eso vive aquí y el formulario solo
// entrega { nombreUsuario, credencial }. Así el formulario (FE-02) no depende de la
// ruta ni del formato de la API, y la integración (FE-03) se ajusta en un solo lugar
// cuando se cierre el contrato HTTP con Junior.
// El cuerpo lleva únicamente esos dos campos: el frontend nunca envía el contador
// de intentos ni la fecha de bloqueo (REST-01).
export const RUTA_LOGIN = '/login';
export const TIEMPO_LIMITE_LOGIN_MS = 15000;

export function enviarCredenciales({ nombreUsuario, credencial }) {
  return solicitar(RUTA_LOGIN, {
    method: 'POST',
    tiempoLimiteMs: TIEMPO_LIMITE_LOGIN_MS,
    body: JSON.stringify({ nombreUsuario, credencial })
  });
}
