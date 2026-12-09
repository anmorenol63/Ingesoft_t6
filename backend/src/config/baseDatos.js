// Conexión con PostgreSQL usando un pool de la librería pg.
// El pool mantiene varias conexiones abiertas y las reutiliza.
// Los repositorios usan consultar() para consultas sueltas y
// obtenerConexion() para las transacciones (hay que liberarla con release()).

const { Pool } = require('pg');
const { configuracion } = require('./configuracion');

const TIEMPO_MAXIMO_CONEXION_MS = 5000;

// Crea un pool hacia la base indicada.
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

  // Si se cae una conexión inactiva (por ejemplo, si se reinicia PostgreSQL),
  // lo registramos para que no se detenga el servidor.
  nuevoPool.on('error', (error) => {
    console.error(`Error en una conexión inactiva con PostgreSQL: ${describirErrorConexion(error, nombreBaseDatos)}`);
  });

  return nuevoPool;
}

// Mensajes para los errores de conexión más comunes (sin mostrar la contraseña).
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

// Pool principal: inventario_dev con npm start, inventario_test con npm test.
const pool = crearPool(configuracion.baseDatos.nombre);

// Ejecuta una consulta con parámetros ($1, $2...) para evitar inyección SQL.
function consultar(texto, parametros = []) {
  return pool.query(texto, parametros);
}

// Entrega una conexión exclusiva del pool, para las transacciones.
function obtenerConexion() {
  return pool.connect();
}

// Comprueba la conexión y devuelve el nombre de la base a la que se conectó.
async function verificarConexion(poolAVerificar = pool) {
  const nombreBaseDatos = poolAVerificar.options.database;
  try {
    const resultado = await poolAVerificar.query('SELECT current_database() AS base_datos');
    return resultado.rows[0].base_datos;
  } catch (error) {
    throw new Error(describirErrorConexion(error, nombreBaseDatos), { cause: error });
  }
}

// Cierra las conexiones del pool principal.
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
