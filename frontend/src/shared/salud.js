
export const RUTA_SALUD = '/api/salud';
const TIEMPO_LIMITE_MS = 5000;

export async function consultarSalud({ tiempoLimiteMs = TIEMPO_LIMITE_MS } = {}) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), tiempoLimiteMs);
  try {
    const respuesta = await fetch(RUTA_SALUD, { signal: controlador.signal, headers: { Accept: 'application/json' } });
    const cuerpo = await leerCuerpo(respuesta);
    if (respuesta.ok) return { conectado: true, detalle: cuerpo.mensaje || cuerpo.estado || null };
    return { conectado: false, detalle: explicarEstado(respuesta.status) };
  } catch {
    return {
      conectado: false,
      detalle: controlador.signal.aborted
        ? 'El servidor tardó demasiado en responder.'
        : 'No hay respuesta del servidor. Comprueba que el backend esté iniciado.'
    };
  } finally {
    clearTimeout(temporizador);
  }
}

async function leerCuerpo(respuesta) {
  try {
    return await respuesta.json();
  } catch {
    return {};
  }
}

function explicarEstado(status) {
  if (status === 404) return 'El backend respondió, pero todavía no tiene la ruta /api/salud.';
  if (status >= 500) return 'No hay respuesta del backend. Comprueba que esté iniciado.';
  return `El servidor respondió con el código ${status}.`;
}
