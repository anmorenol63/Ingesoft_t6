// Controlador de autenticación (capa Presentation).
// Recibe la solicitud HTTP, llama al servicio y arma la respuesta.
// Por ahora solo confirma que la ruta llega aquí; la validación y las
// respuestas se completan en BE-03 y BE-04.

const HTTP_NO_IMPLEMENTADO = 501;

/**
 * Crea el controlador con el servicio que debe usar.
 * Recibirlo como parámetro permite probarlo con un servicio falso.
 * @param {{ autenticar: Function }} servicioAutenticacion
 */
function crearControladorAutenticacion(servicioAutenticacion) {
  async function iniciarSesion(req, res) {
    res.status(HTTP_NO_IMPLEMENTADO).end();
  }

  return { iniciarSesion };
}

module.exports = { crearControladorAutenticacion };
