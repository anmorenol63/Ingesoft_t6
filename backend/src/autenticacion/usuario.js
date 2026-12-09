// Entidad Usuario (capa Service/Domain).
// Representa a una persona registrada que puede iniciar sesión.
// La contraseña se compara contra el hash con bcryptjs; nunca se guarda.

const bcrypt = require('bcryptjs');
const { ErrorAutenticacion } = require('./erroresAutenticacion');

// Forma de un hash de bcrypt: $2a$, $2b$ o $2y$, el costo y 53 caracteres más.
const FORMATO_HASH_BCRYPT = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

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
   * Si el hash guardado no tiene el formato de bcrypt, es un error de datos
   * y se lanza un error en lugar de contarlo como contraseña incorrecta.
   * @param {string} credencial Contraseña escrita por el usuario.
   * @returns {Promise<boolean>} true si coincide.
   * @throws {ErrorAutenticacion} Si el hash guardado no es válido.
   */
  async verificarCredenciales(credencial) {
    if (typeof this.#credencialHash !== 'string' || !FORMATO_HASH_BCRYPT.test(this.#credencialHash)) {
      throw new ErrorAutenticacion('El usuario ' + this.usuarioId + ' tiene un hash de contraseña inválido');
    }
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
    
