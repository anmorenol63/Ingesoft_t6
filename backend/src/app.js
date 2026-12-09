// Aplicación Express: middlewares y rutas.
// No abre el puerto (eso lo hace server.js), así las pruebas pueden usarla con Supertest.

const express = require('express');
const cors = require('cors');
const { configuracion } = require('./config/configuracion');
const { servicioAutenticacion } = require('./autenticacion/moduloAutenticacion');
const { crearControladorAutenticacion, manejarCuerpoInvalido } = require('./autenticacion/controladorAutenticacion');
const { crearRutasAutenticacion } = require('./autenticacion/rutasAutenticacion');

const app = express();

// Solo el frontend configurado puede llamar a la API desde el navegador.
app.use(cors({ origin: configuracion.origenFrontend }));

// Convierte el cuerpo JSON de la solicitud en req.body.
app.use(express.json());

// Comprobación técnica de que el backend está encendido (no es parte de RF-03).
app.get('/api/salud', (req, res) => {
  res.status(200).json({ estado: 'activo' });
});

const controladorAutenticacion = crearControladorAutenticacion(servicioAutenticacion);
app.use('/api/autenticacion', crearRutasAutenticacion(controladorAutenticacion));

// Va después de las rutas: atiende los JSON mal formados.
app.use(manejarCuerpoInvalido);

module.exports = app;
