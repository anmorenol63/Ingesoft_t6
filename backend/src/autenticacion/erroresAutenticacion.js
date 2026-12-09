// Errores técnicos de la autenticación (capa Service/Domain).
// No son resultados: el servicio los lanza y el controlador responde ERROR_INTERNO.

// Error base para los fallos técnicos del proceso de autenticación.
class ErrorAutenticacion extends Error {
  constructor(mensaje, opciones) {
    super(mensaje, opciones);
    this.name = 'ErrorAutenticacion';
  }
}

// El usuario existe pero no tiene registro en estado_autenticacion.
// No se toma como "sin bloqueo": es un error de datos.
class ErrorEstadoInexistente extends ErrorAutenticacion {
  constructor(usuarioId) {
    super('El usuario ' + usuarioId + ' no tiene registro de estado de autenticación');
    this.name = 'ErrorEstadoInexistente';
    this.usuarioId = usuarioId;
  }
}

module.exports = { ErrorAutenticacion, ErrorEstadoInexistente };
