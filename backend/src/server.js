/**
 * Punto de inicio del backend.
 *
 * Toma la aplicación definida en app.js y la pone a escuchar en el puerto
 * indicado por la configuración. Se ejecuta con: npm start
 */

const app = require('./app');
const { configuracion } = require('./config/configuracion');

app.listen(configuracion.puerto, () => {
  console.log(`Servidor escuchando en http://localhost:${configuracion.puerto} (entorno: ${configuracion.entorno})`);
});
