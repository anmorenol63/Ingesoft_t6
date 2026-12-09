// Repositorio de usuarios (capa Persistence).
// Consulta la tabla usuario y devuelve objetos de la entidad Usuario.

const { consultar } = require('../config/baseDatos');
const Usuario = require('./usuario');

const CONSULTA_BUSCAR_POR_NOMBRE = `
  SELECT usuario_id, nombre, nombre_usuario, credencial_hash, activo
  FROM usuario
  WHERE nombre_usuario = $1
`;

// Pasa una fila de la tabla (snake_case) a un Usuario (camelCase).
function filaAUsuario(fila) {
  return new Usuario({
    usuarioId: fila.usuario_id,
    nombre: fila.nombre,
    nombreUsuario: fila.nombre_usuario,
    credencialHash: fila.credencial_hash,
    activo: fila.activo,
  });
}

/**
 * Busca un usuario por su nombre de usuario.
 * También devuelve usuarios inactivos: el servicio decide qué hacer con ellos (RN-08).
 * Si PostgreSQL falla, el error se propaga.
 * @param {string} nombre Nombre de usuario.
 * @returns {Promise<Usuario|null>} El usuario, o null si no existe.
 */
async function buscarPorNombre(nombre) {
  const resultado = await consultar(CONSULTA_BUSCAR_POR_NOMBRE, [nombre]);

  if (resultado.rows.length === 0) {
    return null;
  }
  return filaAUsuario(resultado.rows[0]);
}

module.exports = { buscarPorNombre };
