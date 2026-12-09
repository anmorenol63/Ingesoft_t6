// Repositorio del estado de autenticación (capa Persistence).
// Lee y guarda intentos_fallidos y bloqueado_hasta dentro de una transacción,
// bloqueando la fila del usuario para que dos intentos simultáneos no se pisen (ADR-0005).
// No aplica reglas del bloqueo: guarda el estado tal como se lo entrega el servicio.

const { obtenerConexion } = require('../config/baseDatos');
const EstadoAutenticacion = require('./estadoAutenticacion');
const { ErrorEstadoInexistente } = require('./erroresAutenticacion');

const CONSULTA_BUSCAR_ESTADO =
  'SELECT intentos_fallidos, bloqueado_hasta ' +
  'FROM estado_autenticacion ' +
  'WHERE usuario_id = $1 ' +
  'FOR UPDATE';

const CONSULTA_GUARDAR_ESTADO =
  'UPDATE estado_autenticacion ' +
  'SET intentos_fallidos = $2, bloqueado_hasta = $3 ' +
  'WHERE usuario_id = $1 ' +
  'RETURNING intentos_fallidos, bloqueado_hasta';

// Pasa una fila de la tabla (snake_case) a un EstadoAutenticacion (camelCase).
function filaAEstado(fila) {
  return new EstadoAutenticacion({
    intentosFallidos: fila.intentos_fallidos,
    bloqueadoHasta: fila.bloqueado_hasta,
  });
}

// Operaciones que trabajan sobre la conexión de la transacción abierta.
function crearRepositorioEnTransaccion(conexion) {
  return {
    /**
     * Consulta el estado y bloquea la fila hasta que termine la transacción.
     * @param {number} usuarioId
     * @returns {Promise<EstadoAutenticacion|null>} null si el usuario no tiene registro.
     */
    async buscarEstado(usuarioId) {
      const resultado = await conexion.query(CONSULTA_BUSCAR_ESTADO, [usuarioId]);
      if (resultado.rows.length === 0) {
        return null;
      }
      return filaAEstado(resultado.rows[0]);
    },

    /**
     * Guarda el contador y la fecha de bloqueo del usuario.
     * Si PostgreSQL rechaza los valores (restricciones de DB-03), el error se propaga.
     * @param {number} usuarioId
     * @param {EstadoAutenticacion} estado
     * @returns {Promise<EstadoAutenticacion>} El estado tal como quedó guardado.
     */
    async guardarEstado(usuarioId, estado) {
      const resultado = await conexion.query(CONSULTA_GUARDAR_ESTADO, [
        usuarioId,
        estado.intentosFallidos,
        estado.bloqueadoHasta,
      ]);
      if (resultado.rowCount === 0) {
        throw new ErrorEstadoInexistente(usuarioId);
      }
      return filaAEstado(resultado.rows[0]);
    },
  };
}

/**
 * Ejecuta el trabajo del servicio dentro de una transacción.
 * BEGIN al inicio, COMMIT si todo sale bien y ROLLBACK si hay un error.
 * La conexión se libera siempre.
 * @param {(repositorio: object) => Promise<any>} trabajo Recibe { buscarEstado, guardarEstado }.
 * @returns {Promise<any>} Lo que devuelva el trabajo.
 */
async function ejecutarEnTransaccion(trabajo) {
  const conexion = await obtenerConexion();
  let errorConexion;

  try {
    await conexion.query('BEGIN');
    const resultado = await trabajo(crearRepositorioEnTransaccion(conexion));
    await conexion.query('COMMIT');
    return resultado;
  } catch (error) {
    try {
      await conexion.query('ROLLBACK');
    } catch (errorRollback) {
      // Si no se pudo hacer ROLLBACK, la conexión quedó en mal estado y se descarta.
      errorConexion = errorRollback;
    }
    throw error;
  } finally {
    conexion.release(errorConexion);
  }
}

module.exports = { ejecutarEnTransaccion };
