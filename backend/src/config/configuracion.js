/**
 * Configuración general del backend.
 *
 * Lee las variables de entorno del archivo backend/.env (si existe) y las
 * entrega ya validadas al resto de la aplicación. Así, ningún otro archivo
 * necesita leer process.env directamente.
 *
 * Capa: Config (transversal).
 */

const path = require('node:path');

const RUTA_ARCHIVO_ENTORNO = path.join(__dirname, '..', '..', '.env');
const PUERTO_POR_DEFECTO = 3000;
const ORIGEN_FRONTEND_POR_DEFECTO = 'http://localhost:5173';

/**
 * Carga las variables de backend/.env en process.env.
 * Si el archivo no existe no es un error: se usan las variables
 * del sistema o los valores por defecto.
 * Las variables que ya existen en el sistema no se reemplazan.
 */
function cargarArchivoEntorno() {
  try {
    process.loadEnvFile(RUTA_ARCHIVO_ENTORNO);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

/**
 * Convierte el valor de PORT en un número de puerto válido.
 * @param {string | undefined} valor Texto leído de la variable PORT.
 * @returns {number} Puerto entre 1 y 65535.
 */
function leerPuerto(valor) {
  if (valor === undefined || valor.trim() === '') {
    return PUERTO_POR_DEFECTO;
  }

  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error(`La variable PORT debe ser un número entre 1 y 65535. Valor recibido: "${valor}"`);
  }
  return puerto;
}

/**
 * Obtiene la dirección del frontend autorizada a llamar a la API (CORS).
 * @param {string | undefined} valor Texto leído de la variable ORIGEN_FRONTEND.
 * @returns {string} Dirección del frontend, por ejemplo http://localhost:5173.
 */
function leerOrigenFrontend(valor) {
  if (valor === undefined || valor.trim() === '') {
    return ORIGEN_FRONTEND_POR_DEFECTO;
  }
  return valor.trim();
}

cargarArchivoEntorno();

const configuracion = Object.freeze({
  puerto: leerPuerto(process.env.PORT),
  origenFrontend: leerOrigenFrontend(process.env.ORIGEN_FRONTEND),
  entorno: process.env.NODE_ENV || 'development',
});

module.exports = { configuracion, leerPuerto, leerOrigenFrontend };
