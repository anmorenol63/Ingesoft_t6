/**
 * Comprobaciones básicas de la aplicación Express (src/app.js).
 * Verifican que la aplicación atiende solicitudes HTTP sin abrir un
 * puerto real. Siguen la estructura Arrange, Act, Assert.
 */

const request = require('supertest');
const app = require('../../src/app');
const { configuracion } = require('../../src/config/configuracion');

describe('GET /api/salud', () => {
  test('responde 200 con estado activo', async () => {
    // Arrange
    const ruta = '/api/salud';

    // Act
    const respuesta = await request(app).get(ruta);

    // Assert
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ estado: 'activo' });
  });

  test('autoriza por CORS al origen del frontend configurado', async () => {
    // Arrange
    const origen = configuracion.origenFrontend;

    // Act
    const respuesta = await request(app).get('/api/salud').set('Origin', origen);

    // Assert
    expect(respuesta.headers['access-control-allow-origin']).toBe(origen);
  });
});

describe('Rutas no definidas', () => {
  test('responde 404 a una ruta que no existe', async () => {
    // Arrange
    const rutaInexistente = '/api/ruta-inexistente';

    // Act
    const respuesta = await request(app).get(rutaInexistente);

    // Assert
    expect(respuesta.status).toBe(404);
  });
});
