// Controlador de autenticación (capa Presentation).
// Valida la solicitud HTTP y llama al servicio. No consulta repositorios
// ni aplica reglas de bloqueo: eso lo hace el servicio.
// La traducción del resultado a la respuesta HTTP se completa en BE-04.

const { validarSolicitudAutenticacion } = require('./solicitudAutenticacion');

const HTTP_SOLICITUD_INVALIDA = 400;
const HTTP_NO_IMPLEMENTADO = 501;

const RESPUESTA_SOLICITUD_INVALIDA = {
  codigo: 'SOLICITUD_INVALIDA',
  mensaje: 'Debe ingresar el nombre de usuario y la contraseña',
};

/**
 * Crea el controlador con el servicio que debe usar.
 * Recibirlo como parámetro permite probarlo con un servicio falso.
 * @param {{ autenticar: Function }} servicioAutenticacion
 */
function crearControladorAutenticacion(servicioAutenticacion) {
  async function iniciarSesion(req, res) {
    const solicitud = validarSolicitudAutenticacion(req.body);

    if (!solicitud.valida) {
      res.status(HTTP_SOLICITUD_INVALIDA).json(RESPUESTA_SOLICITUD_INVALIDA);
      return;
    }

    await servicioAutenticacion.autenticar(solicitud.nombreUsuario, solicitud.credencial);

    // Pendiente BE-04: convertir el resultado en la respuesta HTTP del contrato.
    res.status(HTTP_NO_IMPLEMENTADO).end();
  }

  return { iniciarSesion };
}

// Si el cuerpo no es un JSON válido, express.json() falla antes de llegar a la ruta.
// Este middleware responde como una solicitud inválida en vez del error por defecto.
function manejarCuerpoInvalido(error, req, res, next) {
  if (error.type === 'entity.parse.failed') {
    res.status(HTTP_SOLICITUD_INVALIDA).json(RESPUESTA_SOLICITUD_INVALIDA);
    return;
  }
  next(error);
}

module.exports = { crearControladorAutenticacion, manejarCuerpoInvalido };
