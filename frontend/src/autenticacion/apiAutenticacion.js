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

export async function solicitar(ruta, opciones = {}) {
  let response;
  try {
    response = await fetch(`/api${ruta}`, { credentials: 'same-origin', ...opciones,
      headers: { 'Content-Type': 'application/json', ...opciones.headers } });
  } catch {
    const error = new Error('No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.');
    Object.assign(error, { status: 0, data: {} });
    throw error;
  }
  const data = await leerCuerpo(response);
  if (!response.ok) {
    const mensaje = data.mensaje || MENSAJES_POR_ESTADO[response.status] || 'No se pudo completar la solicitud.';
    const error = new Error(mensaje);
    Object.assign(error, { status: response.status, data });
    throw error;
  }
  return data;
}
