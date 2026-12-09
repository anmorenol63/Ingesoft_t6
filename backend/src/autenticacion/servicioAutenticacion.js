// Servicio de autenticación (capa Service/Domain).
// Coordina el caso de uso CU-03: busca al usuario, revisa el bloqueo,
// verifica la contraseña y guarda el estado, todo según RN-01 a RN-08.

const { ResultadoAutenticacion } = require('./resultadoAutenticacion');
const { ErrorEstadoInexistente } = require('./erroresAutenticacion');

class ServicioAutenticacion {
  #repositorioUsuario;
  #repositorioEstado;
  #reloj;

  /**
   * Recibe sus dependencias al crearse, así en las pruebas se pueden
   * reemplazar por repositorios falsos y un reloj con hora fija.
   * @param {object} dependencias
   * @param {{ buscarPorNombre: Function }} dependencias.repositorioUsuario
   * @param {{ ejecutarEnTransaccion: Function }} dependencias.repositorioEstado
   * @param {{ ahora: () => Date }} dependencias.reloj
   */
  constructor({ repositorioUsuario, repositorioEstado, reloj }) {
    this.#repositorioUsuario = repositorioUsuario;
    this.#repositorioEstado = repositorioEstado;
    this.#reloj = reloj;
  }

    /**
   * Procesa un intento de inicio de sesión.
   * Los errores técnicos no se convierten en resultado: se propagan y, si
   * ocurren dentro de la transacción, el estado guardado no cambia (ROLLBACK).
   * @param {string} nombreUsuario
   * @param {string} credencial
   * @returns {Promise<ResultadoAutenticacion>}
   * @throws {ErrorEstadoInexistente} Si el usuario no tiene registro de estado.
   * @throws {ErrorAutenticacion} Si el hash de la contraseña guardada no es válido.
   * @throws {Error} Si PostgreSQL falla al consultar o guardar.
   */
  async autenticar(nombreUsuario, credencial) {
    const usuario = await this.#repositorioUsuario.buscarPorNombre(nombreUsuario);

    // RN-08: usuario inexistente o inactivo responde igual que una contraseña
    // incorrecta y no toca el estado de autenticación.
    if (usuario === null || !usuario.estaActivo()) {
      return ResultadoAutenticacion.credencialesIncorrectas();
    }

    return this.#repositorioEstado.ejecutarEnTransaccion(async (repositorio) => {
      const estado = await repositorio.buscarEstado(usuario.usuarioId);
      if (estado === null) {
        throw new ErrorEstadoInexistente(usuario.usuarioId);
      }

      const ahora = this.#reloj.ahora();

      // RN-04 y RN-06: con un bloqueo vigente no se revisa la contraseña
      // ni se guarda nada.
      if (estado.estaBloqueado(ahora)) {
        return ResultadoAutenticacion.bloqueoVigente();
      }

      const credencialCorrecta = await usuario.verificarCredenciales(credencial);

      // RN-02: el acceso correcto reinicia el contador.
      if (credencialCorrecta) {
        estado.registrarExito();
        await repositorio.guardarEstado(usuario.usuarioId, estado);
        return ResultadoAutenticacion.exitoso(usuario);
      }

      // RN-01, RN-03 y RN-07: se registra el fallo y puede activarse el bloqueo.
      const seActivoBloqueo = estado.registrarFallo(ahora);
      await repositorio.guardarEstado(usuario.usuarioId, estado);

      return seActivoBloqueo
        ? ResultadoAutenticacion.bloqueoActivado()
        : ResultadoAutenticacion.credencialesIncorrectas();
    });
  }
}

module.exports = ServicioAutenticacion;
