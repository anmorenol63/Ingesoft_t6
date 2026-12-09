// Entidad Usuario (capa Service/Domain).
// Representa a una persona registrada que puede iniciar sesión.
// La contraseña se compara contra el hash con bcryptjs; nunca se guarda.

const bcrypt = require('bcryptjs');

class Usuario {
  // El hash y el estado de la cuenta son privados (#): no se pueden leer desde
  // fuera ni aparecen si el objeto se convierte a JSON.
  #credencialHash;
  #activo;

  /**
   * @param {object} datos
   * @param {number} datos.usuarioId
   * @param {string} datos.nombre
   * @param {string} datos.nombreUsuario
   * @param {string} datos.credencialHash Hash bcrypt guardado en la base de datos.
   * @param {boolean} datos.activo
   */
  constructor({ usuarioId, nombre, nombreUsuario, credencialHash, activo }) {
    this.usuarioId = usuarioId;
    this.nombre = nombre;
    this.nombreUsuario = nombreUsuario;
    this.#credencialHash = credencialHash;
    this.#activo = activo;
  }

  /**
   * Compara la contraseña ingresada con el hash guardado.
   * @param {string} credencial Contraseña escrita por el usuario.
   * @returns {Promise<boolean>} true si coincide.
   */
  async verificarCredenciales(credencial) {
    return bcrypt.compare(credencial, this.#credencialHash);
  }

  /**
   * Indica si la cuenta está habilitada (RN-08).
   * @returns {boolean}
   */
  estaActivo() {
    return this.#activo;
  }
}

module.exports = Usuario;
