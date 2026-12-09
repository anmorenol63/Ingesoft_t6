// Entidad EstadoAutenticacion (capa Service/Domain).
// Guarda cuántos fallos seguidos lleva un usuario y hasta cuándo está bloqueado.
// Aquí están las reglas del bloqueo; el repositorio solo lee y guarda estos datos.

const { MAX_INTENTOS_FALLIDOS, DURACION_BLOQUEO_MINUTOS } = require('../config/constantesAutenticacion');

const MILISEGUNDOS_POR_MINUTO = 60 * 1000;

class EstadoAutenticacion {
  #intentosFallidos;
  #bloqueadoHasta;

  /**
   * @param {object} [datos]
   * @param {number} [datos.intentosFallidos=0]
   * @param {Date|null} [datos.bloqueadoHasta=null]
   */
  constructor({ intentosFallidos = 0, bloqueadoHasta = null } = {}) {
    this.#intentosFallidos = intentosFallidos;
    this.#bloqueadoHasta = bloqueadoHasta ? new Date(bloqueadoHasta) : null;
  }

  get intentosFallidos() {
    return this.#intentosFallidos;
  }

  get bloqueadoHasta() {
    return this.#bloqueadoHasta ? new Date(this.#bloqueadoHasta) : null;
  }

  /**
   * Indica si hay un bloqueo vigente (RN-04 y RN-05).
   * El bloqueo termina justo a la hora de bloqueadoHasta.
   * @param {Date} ahora Hora del intento, tomada del reloj del servicio.
   * @returns {boolean}
   */
  estaBloqueado(ahora) {
    return this.#bloqueadoHasta !== null && ahora.getTime() < this.#bloqueadoHasta.getTime();
  }

  /**
   * Registra un intento fallido (RN-01 y RN-03).
   * Al llegar a MAX_INTENTOS_FALLIDOS se bloquea por DURACION_BLOQUEO_MINUTOS.
   * Si había un bloqueo que ya terminó, empieza un nuevo ciclo con 1 fallo (RN-07).
   * @param {Date} ahora Hora del intento, tomada del reloj del servicio.
   * @returns {boolean} true si este fallo activó el bloqueo.
   */
  registrarFallo(ahora) {
    // Durante un bloqueo vigente no se cambia nada (RN-06).
    if (this.estaBloqueado(ahora)) {
      return false;
    }

    // El bloqueo anterior ya terminó: empieza un nuevo ciclo (RN-07).
    if (this.#bloqueadoHasta !== null) {
      this.#intentosFallidos = 1;
      this.#bloqueadoHasta = null;
      return false;
    }

    this.#intentosFallidos = Math.min(this.#intentosFallidos + 1, MAX_INTENTOS_FALLIDOS);

    if (this.#intentosFallidos === MAX_INTENTOS_FALLIDOS) {
      this.#bloqueadoHasta = new Date(ahora.getTime() + DURACION_BLOQUEO_MINUTOS * MILISEGUNDOS_POR_MINUTO);
      return true;
    }
    return false;
  }

  /**
   * Reinicia el estado después de un inicio de sesión exitoso (RN-02).
   */
  registrarExito() {
    this.#intentosFallidos = 0;
    this.#bloqueadoHasta = null;
  }
}

module.exports = EstadoAutenticacion;
