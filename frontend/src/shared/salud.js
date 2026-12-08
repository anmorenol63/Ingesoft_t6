// SCRUM-68: Archivo nuevo. Paso "View → Ping" del tablero: antes de construir el
// login, comprobar que el frontend VE al backend. Si esta consulta falla, el
// problema es de configuración (puerto, proxy, backend apagado) y no de la
// lógica de autenticación.
//
// La ruta GET /api/salud la implementa Junior en el backend (BE-01). Su respuesta
// exacta se documentará en el OpenAPI; aquí se acepta cualquier respuesta 2xx y,
// si trae un campo "mensaje" o "estado", se muestra.

export const RUTA_SALUD = '/api/salud';
const TIEMPO_LIMITE_MS = 5000;

// SCRUM-68: Devuelve siempre un objeto { conectado, detalle } y nunca lanza
// errores, para que la pantalla pueda mostrar el resultado sin try/catch.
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

// SCRUM-68: Si el cuerpo no es JSON (por ejemplo, la respuesta vacía del proxy de
// Vite cuando el backend está apagado), se usa un objeto vacío en vez de fallar.
async function leerCuerpo(respuesta) {
  try {
    return await respuesta.json();
  } catch {
    return {};
  }
}

// SCRUM-68: Mensajes según el código HTTP, pensados para diagnosticar la conexión.
function explicarEstado(status) {
  if (status === 404) return 'El backend respondió, pero todavía no tiene la ruta /api/salud.';
  if (status >= 500) return 'No hay respuesta del backend. Comprueba que esté iniciado.';
  return `El servidor respondió con el código ${status}.`;
}
