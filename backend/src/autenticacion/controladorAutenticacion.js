// Controlador de autenticación (capa Presentation).
// Valida la solicitud HTTP, llama al servicio y envía la respuesta del contrato.
// No consulta repositorios ni aplica reglas de bloqueo: eso lo hace el servicio.

const { validarSolicitudAutenticacion } = require('./solicitudAutenticacion');
const {
  crearRespuestaResultado,
  crearRespuestaSolicitudInvalida,
  crearRespuestaErrorInterno,
} = require('./respuestaAutenticacion');

function enviar(res, respuesta) {
  res.status(respuesta.estadoHttp).json(respuesta.cuerpo);
}

/**
 * Crea el controlador con el servicio que debe usar.
 * Recibirlo como parámetro permite probarlo con un servicio falso.
 * @param {{ autenticar: Function }} servicioAutenticacion
 */
function crearControladorAutenticacion(servicioAutenticacion) {
  async function iniciarSesion(req, res) {
    const solicitud = validarSolicitudAutenticacion(req.body);

    if (!solicitud.valida) {
      enviar(res, crearRespuestaSolicitudInvalida());
      return;
    }

    try {
      const resultado = await servicioAutenticacion.autenticar(solicitud.nombreUsuario, solicitud.credencial);
      enviar(res, crearRespuestaResultado(resultado));
    } catch (error) {
      // El detalle queda en la consola del servidor; al cliente solo le llega ERROR_INTERNO.
      console.error('Error al autenticar: ' + error.message);
      enviar(res, crearRespuestaErrorInterno());
    }
  }

  return { iniciarSesion };
}

// Si el cuerpo no es un JSON válido, express.json() falla antes de llegar a la ruta.
// Este middleware responde como una solicitud inválida en vez del error por defecto.
function manejarCuerpoInvalido(error, req, res, next) {
  if (error.type === 'entity.parse.failed') {
    enviar(res, crearRespuestaSolicitudInvalida());
    return;
  }
  next(error);
}

module.exports = { crearControladorAutenticacion, manejarCuerpoInvalido };
