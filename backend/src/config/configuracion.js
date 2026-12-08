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
const PUERTO_BASE_DATOS_POR_DEFECTO = 5432;
const ENTORNO_PRUEBAS = 'test';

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
 * Convierte el texto de una variable en un número de puerto válido.
 * @param {string | undefined} valor Texto leído de la variable.
 * @param {string} [nombreVariable='PORT'] Nombre de la variable, para el mensaje de error.
 * @param {number} [puertoPorDefecto=3000] Puerto que se usa si la variable está vacía.
 * @returns {number} Puerto entre 1 y 65535.
 */
function leerPuerto(valor, nombreVariable = 'PORT', puertoPorDefecto = PUERTO_POR_DEFECTO) {
  if (valor === undefined || valor.trim() === '') {
    return puertoPorDefecto;
  }

  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error(`La variable ${nombreVariable} debe ser un número entre 1 y 65535. Valor recibido: "${valor}"`);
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

/**
 * Devuelve el texto de una variable o un valor por defecto si está vacía.
 * @param {string | undefined} valor Texto leído de la variable.
 * @param {string} valorPorDefecto Valor que se usa si la variable está vacía.
 * @returns {string}
 */
function leerTexto(valor, valorPorDefecto) {
  if (valor === undefined || valor.trim() === '') {
    return valorPorDefecto;
  }
  return valor.trim();
}

/**
 * Elige la base de datos según el entorno: inventario_test cuando se
 * ejecutan las pruebas (Jest define NODE_ENV=test) e inventario_dev en
 * cualquier otro caso.
 * @param {string} entorno Valor de NODE_ENV.
 * @param {string} nombreDesarrollo Nombre de la base de desarrollo.
 * @param {string} nombrePruebas Nombre de la base de pruebas.
 * @returns {string} Nombre de la base de datos que se debe usar.
 */
function elegirBaseDatos(entorno, nombreDesarrollo, nombrePruebas) {
  return entorno === ENTORNO_PRUEBAS ? nombrePruebas : nombreDesarrollo;
}

cargarArchivoEntorno();

const entorno = process.env.NODE_ENV || 'development';
const nombreBaseDesarrollo = leerTexto(process.env.BD_NOMBRE_DESARROLLO, 'inventario_dev');
const nombreBasePruebas = leerTexto(process.env.BD_NOMBRE_PRUEBAS, 'inventario_test');

const configuracion = Object.freeze({
  puerto: leerPuerto(process.env.PORT),
  origenFrontend: leerOrigenFrontend(process.env.ORIGEN_FRONTEND),
  entorno,
  baseDatos: Object.freeze({
    servidor: leerTexto(process.env.BD_SERVIDOR, 'localhost'),
    puerto: leerPuerto(process.env.BD_PUERTO, 'BD_PUERTO', PUERTO_BASE_DATOS_POR_DEFECTO),
    usuario: leerTexto(process.env.BD_USUARIO, 'postgres'),
    // La contraseña no se recorta ni se muestra nunca en mensajes.
    contrasena: process.env.BD_CONTRASENA || '',
    nombre: elegirBaseDatos(entorno, nombreBaseDesarrollo, nombreBasePruebas),
    nombreDesarrollo: nombreBaseDesarrollo,
    nombrePruebas: nombreBasePruebas,
  }),
});

module.exports = { configuracion, leerPuerto, leerOrigenFrontend, elegirBaseDatos };
