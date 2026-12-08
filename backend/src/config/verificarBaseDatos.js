/**
 * Comprobación de la conexión con las dos bases de datos del proyecto.
 *
 * Intenta conectarse a inventario_dev y a inventario_test con los datos de
 * backend/.env e informa el resultado de cada una. No crea ni modifica nada.
 *
 * Se ejecuta con: npm run verificar:bd
 */

const { configuracion } = require('./configuracion');
const { crearPool, verificarConexion } = require('./baseDatos');

async function verificarBase(nombreBaseDatos) {
  const pool = crearPool(nombreBaseDatos);
  try {
    const baseConectada = await verificarConexion(pool);
    console.log(`✔ Conexión correcta con "${baseConectada}"`);
    return true;
  } catch (error) {
    console.error(`✘ ${error.message}`);
    return false;
  } finally {
    await pool.end();
  }
}

async function main() {
  const { servidor, puerto, usuario, nombreDesarrollo, nombrePruebas } = configuracion.baseDatos;
  console.log(`Verificando PostgreSQL en ${servidor}:${puerto} con el usuario "${usuario}"...`);

  const desarrolloCorrecta = await verificarBase(nombreDesarrollo);
  const pruebasCorrecta = await verificarBase(nombrePruebas);

  if (!desarrolloCorrecta || !pruebasCorrecta) {
    process.exitCode = 1;
  }
}

main();
