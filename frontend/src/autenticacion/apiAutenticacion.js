// SCRUM-51: Mensajes de respaldo por código HTTP. Solo se usan cuando el backend
// no envía su propio "mensaje" (por ejemplo, si el proxy de Vite responde porque
// el backend está apagado). Si el backend envía mensaje, siempre se muestra el suyo.
const MENSAJES_POR_ESTADO = {
  400: 'Los datos enviados no son válidos.',
  401: 'Usuario o contraseña incorrectos.',
  423: 'Acceso bloqueado temporalmente.',
  500: 'El servidor no está disponible en este momento. Intenta nuevamente.',
  502: 'El servidor no está disponible en este momento. Intenta nuevamente.',
  503: 'No se pudo completar la operación. Intenta nuevamente.',
  504: 'El servidor tardó demasiado en responder. Intenta nuevamente.'
};

// SCRUM-51: Antes se llamaba directamente a response.json(). Si la respuesta no
// era JSON (cuerpo vacío o una página de error), esa llamada fallaba y en pantalla
// aparecía un error técnico en inglés, como "Unexpected end of JSON input".
// Ahora el error de lectura se captura: si el cuerpo no es JSON, se usa {} y el
// mensaje se toma de MENSAJES_POR_ESTADO.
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
    // SCRUM-51: status 0 indica que no hubo respuesta del servidor (sin conexión).
    // Así quien llama puede distinguir este caso de un error devuelto por el backend.
    const error = new Error('No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.');
    Object.assign(error, { status: 0, data: {} });
    throw error;
  }
  const data = await leerCuerpo(response);
  if (!response.ok) {
    // SCRUM-51: Prioridad del mensaje: 1) el que envía el backend, 2) el de respaldo
    // según el código HTTP, 3) uno genérico.
    const mensaje = data.mensaje || MENSAJES_POR_ESTADO[response.status] || 'No se pudo completar la solicitud.';
    const error = new Error(mensaje);
    Object.assign(error, { status: response.status, data });
    throw error;
  }
  return data;
}
