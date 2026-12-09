// Rutas del módulo de autenticación (capa Presentation).
// Asocia cada ruta HTTP con la función del controlador que la atiende.
// Contrato: docs/api/openapi.yaml

const express = require('express');

/**
 * @param {{ iniciarSesion: Function }} controlador
 * @returns {import('express').Router}
 */
function crearRutasAutenticacion(controlador) {
  const rutas = express.Router();

  // POST /api/autenticacion/login (el prefijo se pone en app.js)
  rutas.post('/login', controlador.iniciarSesion);

  return rutas;
}

module.exports = { crearRutasAutenticacion };
