// Punto de inicio del backend: pone a escuchar la aplicación. Se ejecuta con npm start.

const app = require('./app');
const { configuracion } = require('./config/configuracion');

app.listen(configuracion.puerto, () => {
  console.log('Servidor escuchando en http://localhost:' + configuracion.puerto + ' (entorno: ' + configuracion.entorno + ')');
});
