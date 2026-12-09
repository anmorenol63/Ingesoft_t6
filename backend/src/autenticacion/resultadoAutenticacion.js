// Resultado de un intento de autenticación (capa Service/Domain).
// Es lo que el servicio le devuelve al controlador.
// Códigos y mensajes según la sección 3.1 del diseño de interacción.

const { DURACION_BLOQUEO_MINUTOS } = require('../config/constantesAutenticacion');

const CODIGOS_RESULTADO = Object.freeze({
  AUTENTICACION_EXITOSA: 'AUTENTICACION_EXITOSA',
  CREDENCIALES_INCORRECTAS: 'CREDENCIALES_INCORRECTAS',
  BLOQUEO_ACTIVADO: 'BLOQUEO_ACTIVADO',
  BLOQUEO_VIGENTE: 'BLOQUEO_VIGENTE',
});

const MENSAJES_RESULTADO = Object.freeze({
  AUTENTICACION_EXITOSA: 'Autenticación exitosa',
  CREDENCIALES_INCORRECTAS: 'Credenciales incorrectas',
  BLOQUEO_ACTIVADO: 'Acceso bloqueado por ' + DURACION_BLOQUEO_MINUTOS + ' minutos',
  BLOQUEO_VIGENTE: 'Bloqueo temporal vigente',
});

class ResultadoAutenticacion {
  /**
   * @param {boolean} autenticado
   * @param {string} codigo Uno de CODIGOS_RESULTADO.
   * @param {import('./usuario')|null} usuario Solo en la autenticación exitosa.
   */
  constructor(autenticado, codigo, usuario = null) {
    this.autenticado = autenticado;
    this.codigo = codigo;
    this.mensaje = MENSAJES_RESULTADO[codigo];
    this.usuario = usuario;
    Object.freeze(this);
  }

  static exitoso(usuario) {
    return new ResultadoAutenticacion(true, CODIGOS_RESULTADO.AUTENTICACION_EXITOSA, usuario);
  }

  static credencialesIncorrectas() {
    return new ResultadoAutenticacion(false, CODIGOS_RESULTADO.CREDENCIALES_INCORRECTAS);
  }

  static bloqueoActivado() {
    return new ResultadoAutenticacion(false, CODIGOS_RESULTADO.BLOQUEO_ACTIVADO);
  }

  static bloqueoVigente() {
    return new ResultadoAutenticacion(false, CODIGOS_RESULTADO.BLOQUEO_VIGENTE);
  }
}

module.exports = { ResultadoAutenticacion, CODIGOS_RESULTADO, MENSAJES_RESULTADO };
