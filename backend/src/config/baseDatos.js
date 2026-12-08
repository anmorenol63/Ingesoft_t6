/**
 * Conexión del backend con PostgreSQL.
 *
 * Usa un "pool" (conjunto de conexiones) de la librería pg: en lugar de
 * abrir y cerrar una conexión en cada consulta, el pool mantiene algunas
 * conexiones abiertas y las reutiliza.
 *
 * Los repositorios (capa Persistence) usan:
 *  - consultar(texto, parametros): para una consulta suelta.
 *  - obtenerConexion(): para una transacción (BEGIN ... COMMIT/ROLLBACK).
 *    Quien la obtiene debe liberarla siempre con conexion.release().
 *
 * Capa: Config (conexión con PostgreSQL).
 */

const { Pool } = require('pg');
const { configuracion } = require('./configuracion');

const TIEMPO_MAXIMO_CONEXION_MS = 5000;

/**
 * Crea un pool de conexiones hacia una base de datos.
 * @param {string} nombreBaseDatos Base a la que se conecta el pool.
 * @returns {import('pg').Pool}
 */
function crearPool(nombreBaseDatos) {
  const { servidor, puerto, usuario, contrasena } = configuracion.baseDatos;

  const nuevoPool = new Pool({
    host: servidor,
    port: puerto,
    user: usuario,
    password: contrasena,
    database: nombreBaseDatos,
    connectionTimeoutMillis: TIEMPO_MAXIMO_CONEXION_MS,
  });

  // Si una conexión que estaba inactiva en el pool se cae (por ejemplo,
  // porque se reinició PostgreSQL), se registra el problema en lugar de
  // detener el servidor.
  nuevoPool.on('error', (error) => {
    console.error(`Error en una conexión inactiva con PostgreSQL: ${describirErrorConexion(error, nombreBaseDatos)}`);
  });

  return nuevoPool;
}

/**
 * Traduce los errores de conexión más comunes a un mensaje claro.
 * El mensaje nunca incluye la contraseña.
 * @param {Error & { code?: string }} error Error lanzado por pg.
 * @param {string} nombreBaseDatos Base a la que se intentaba conectar.
 * @returns {string}
 */
function describirErrorConexion(error, nombreBaseDatos) {
  const { servidor, puerto, usuario } = configuracion.baseDatos;

  switch (error.code) {
    case 'ECONNREFUSED':
      return `PostgreSQL no responde en ${servidor}:${puerto}. Verifique que el servicio esté iniciado y el valor de BD_PUERTO.`;
    case 'ENOTFOUND':
      return `No se encontró el servidor "${servidor}". Revise BD_SERVIDOR.`;
    case '28P01':
      return `Usuario o contraseña incorrectos para "${usuario}". Revise BD_USUARIO y BD_CONTRASENA en backend/.env.`;
    case '3D000':
      return `La base de datos "${nombreBaseDatos}" no existe. Créela en pgAdmin.`;
    default:
      return `No fue posible conectarse a "${nombreBaseDatos}" (${error.code || 'sin código'}).`;
  }
}

// Pool principal: se conecta a la base que corresponde al entorno
// (inventario_dev con npm start, inventario_test con npm test).
const pool = crearPool(configuracion.baseDatos.nombre);

/**
 * Ejecuta una consulta SQL con parámetros.
 * Usar siempre parámetros ($1, $2, ...) en lugar de unir textos,
 * para evitar la inyección de SQL.
 * @param {string} texto Consulta SQL, por ejemplo 'SELECT * FROM usuario WHERE nombre_usuario = $1'.
 * @param {Array} [parametros] Valores de $1, $2, ...
 * @returns {Promise<import('pg').QueryResult>}
 */
function consultar(texto, parametros = []) {
  return pool.query(texto, parametros);
}

/**
 * Entrega una conexión exclusiva del pool, necesaria para las transacciones.
 * Quien la obtiene debe liberarla siempre con conexion.release().
 * @returns {Promise<import('pg').PoolClient>}
 */
function obtenerConexion() {
  return pool.connect();
}

/**
 * Comprueba que se pueda consultar una base de datos.
 * @param {import('pg').Pool} [poolAVerificar] Pool que se comprueba (por defecto, el principal).
 * @returns {Promise<string>} Nombre de la base a la que se conectó.
 * @throws {Error} Con un mensaje claro y sin la contraseña, si la conexión falla.
 */
async function verificarConexion(poolAVerificar = pool) {
  const nombreBaseDatos = poolAVerificar.options.database;
  try {
    const resultado = await poolAVerificar.query('SELECT current_database() AS base_datos');
    return resultado.rows[0].base_datos;
  } catch (error) {
    throw new Error(describirErrorConexion(error, nombreBaseDatos), { cause: error });
  }
}

/**
 * Cierra todas las conexiones del pool principal.
 * Se usa al terminar las pruebas o al apagar el servidor.
 * @returns {Promise<void>}
 */
function cerrarConexiones() {
  return pool.end();
}

module.exports = {
  consultar,
  obtenerConexion,
  verificarConexion,
  cerrarConexiones,
  crearPool,
  describirErrorConexion,
};
