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

// SCRUM-53: Código propio para "el servidor no respondió a tiempo". Se usa 408
// (Request Timeout) para que el formulario lo trate como un error del servidor y
// no como falta de conexión.
export const ESTADO_TIEMPO_AGOTADO = 408;

// SCRUM-53: Nueva opción "tiempoLimiteMs". Si el servidor no responde dentro de
// ese tiempo, la solicitud se cancela con AbortController. Sin esto, si el
// backend se quedaba colgado, el formulario permanecía en "Comprobando…" para
// siempre, porque el bloqueo contra envíos duplicados nunca se liberaba.
// Es opcional: las demás pantallas que usan solicitar() no cambian.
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
    // SCRUM-53: leerCuerpo ignora sus propios errores; si el límite se cumplió
    // mientras se leía la respuesta, se trata igual que una respuesta que no llegó.
    if (controlador?.signal.aborted) throw new Error('Tiempo agotado');
  } catch {
    // SCRUM-53: Si la cancelación vino del temporizador, se informa que el
    // servidor tardó demasiado; si no, es un problema de conexión como antes.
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
