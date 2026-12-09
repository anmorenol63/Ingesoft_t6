// Configuración del backend.
// Lee las variables de backend/.env y las deja validadas en un solo objeto,
// así el resto del código no tiene que leer process.env.

const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

const RUTA_ARCHIVO_ENTORNO = path.join(__dirname, '..', '..', '.env');
const PUERTO_POR_DEFECTO = 3000;
const ORIGEN_FRONTEND_POR_DEFECTO = 'http://localhost:5173';
const PUERTO_BASE_DATOS_POR_DEFECTO = 5432;
const ENTORNO_PRUEBAS = 'test';

// Carga backend/.env. Si no existe, se usan los valores por defecto.
// Las variables que ya están definidas en el sistema no se reemplazan.
// Leemos el archivo con parseEnv y no con process.loadEnvFile porque, dentro de Jest,
// loadEnvFile no llega al process.env que ven las pruebas y la contraseña quedaba vacía.
function cargarArchivoEntorno() {
  let contenido;
  try {
    contenido = fs.readFileSync(RUTA_ARCHIVO_ENTORNO, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return;
    }
    throw error;
  }

  const variables = parseEnv(contenido);
  for (const nombre of Object.keys(variables)) {
    if (process.env[nombre] === undefined) {
      process.env[nombre] = variables[nombre];
    }
  }
}

// Convierte el texto de una variable en un puerto válido (1 a 65535).
function leerPuerto(valor, nombreVariable = 'PORT', puertoPorDefecto = PUERTO_POR_DEFECTO) {
  if (valor === undefined || valor.trim() === '') {
    return puertoPorDefecto;
  }

  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error('La variable ' + nombreVariable + ' debe ser un número entre 1 y 65535. Valor recibido: "' + valor + '"');
  }
  return puerto;
}

// Dirección del frontend que puede llamar a la API (CORS).
function leerOrigenFrontend(valor) {
  if (valor === undefined || valor.trim() === '') {
    return ORIGEN_FRONTEND_POR_DEFECTO;
  }
  return valor.trim();
}

// Devuelve el valor de la variable o uno por defecto si está vacía.
function leerTexto(valor, valorPorDefecto) {
  if (valor === undefined || valor.trim() === '') {
    return valorPorDefecto;
  }
  return valor.trim();
}

// Con npm test (Jest pone NODE_ENV=test) se usa la base de pruebas;
// en los demás casos, la de desarrollo.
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
    // La contraseña no se recorta ni se muestra en ningún mensaje.
    contrasena: process.env.BD_CONTRASENA || '',
    nombre: elegirBaseDatos(entorno, nombreBaseDesarrollo, nombreBasePruebas),
    nombreDesarrollo: nombreBaseDesarrollo,
    nombrePruebas: nombreBasePruebas,
  }),
});

module.exports = { configuracion, leerPuerto, leerOrigenFrontend, elegirBaseDatos };
