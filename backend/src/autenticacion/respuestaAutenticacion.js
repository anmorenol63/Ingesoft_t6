// Respuestas HTTP de la autenticación (capa Presentation, DTO).
// Convierte el ResultadoAutenticacion del servicio en el código HTTP y el cuerpo JSON
// definidos en la sección 3.3 del diseño de interacción y en docs/api/openapi.yaml.
// El cuerpo siempre lleva codigo y mensaje; nunca incluye credencialHash.

const HTTP_POR_CODIGO = Object.freeze({
  AUTENTICACION_EXITOSA: 200,
  CREDENCIALES_INCORRECTAS: 401,
  BLOQUEO_ACTIVADO: 423,
  BLOQUEO_VIGENTE: 423,
});

const HTTP_SOLICITUD_INVALIDA = 400;
const HTTP_ERROR_INTERNO = 500;

const MENSAJE_SOLICITUD_INVALIDA = 'Debe ingresar el nombre de usuario y la contraseña';
const MENSAJE_ERROR_INTERNO = 'No fue posible procesar la solicitud. Intente nuevamente';

/**
 * @typedef {{ estadoHttp: number, cuerpo: object }} RespuestaHttp
 */

/** @returns {RespuestaHttp} */
function crearRespuestaSolicitudInvalida() {
  return {
    estadoHttp: HTTP_SOLICITUD_INVALIDA,
    cuerpo: { codigo: 'SOLICITUD_INVALIDA', mensaje: MENSAJE_SOLICITUD_INVALIDA },
  };
}

/** @returns {RespuestaHttp} Sin detalles internos del error. */
function crearRespuestaErrorInterno() {
  return {
    estadoHttp: HTTP_ERROR_INTERNO,
    cuerpo: { codigo: 'ERROR_INTERNO', mensaje: MENSAJE_ERROR_INTERNO },
  };
}

/**
 * @param {import('./resultadoAutenticacion').ResultadoAutenticacion} resultado
 * @returns {RespuestaHttp}
 */
function crearRespuestaResultado(resultado) {
  const estadoHttp = HTTP_POR_CODIGO[resultado.codigo];

  // Un código que no está en el contrato se trata como error interno.
  if (estadoHttp === undefined) {
    return crearRespuestaErrorInterno();
  }

  const cuerpo = { codigo: resultado.codigo, mensaje: resultado.mensaje };

  // Solo los datos públicos del usuario; el hash nunca sale del backend.
  if (resultado.autenticado && resultado.usuario) {
    cuerpo.usuario = {
      usuarioId: resultado.usuario.usuarioId,
      nombre: resultado.usuario.nombre,
      nombreUsuario: resultado.usuario.nombreUsuario,
    };
  }

  return { estadoHttp, cuerpo };
}

module.exports = {
  crearRespuestaResultado,
  crearRespuestaSolicitudInvalida,
  crearRespuestaErrorInterno,
};
