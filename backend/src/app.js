/**
 * Configuración de la aplicación Express.
 *
 * Este archivo crea la aplicación y registra los middlewares y las rutas,
 * pero NO la pone a escuchar en un puerto. De eso se encarga server.js.
 * Separarlos permite que las pruebas con Supertest usen la aplicación
 * sin abrir un puerto real.
 *
 * Capa: Presentation (punto de entrada HTTP).
 */

const express = require('express');
const cors = require('cors');
const { configuracion } = require('./config/configuracion');

const app = express();

// Permite que el frontend (y solo él) llame a la API desde el navegador.
app.use(cors({ origin: configuracion.origenFrontend }));

// Convierte el cuerpo JSON de las solicitudes en un objeto (req.body).
app.use(express.json());

// Comprobación técnica: indica que el backend está en ejecución.
// No forma parte de RF-03. Contrato: GET /api/salud en docs/api/openapi.yaml.
app.get('/api/salud', (req, res) => {
  res.status(200).json({ estado: 'activo' });
});

// Las rutas del módulo de autenticación se registran aquí (tarea BE-02):
// POST /api/autenticacion/login

module.exports = app;
