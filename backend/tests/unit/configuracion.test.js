/**
 * Comprobaciones básicas de la lectura de la configuración
 * (src/config/configuracion.js). Siguen la estructura Arrange, Act, Assert.
 */

const { leerPuerto, leerOrigenFrontend } = require('../../src/config/configuracion');

describe('leerPuerto', () => {
  test('usa el puerto 3000 cuando PORT no está definida', () => {
    // Arrange
    const valor = undefined;

    // Act
    const puerto = leerPuerto(valor);

    // Assert
    expect(puerto).toBe(3000);
  });

  test('convierte a número un puerto válido', () => {
    // Arrange
    const valor = '4000';

    // Act
    const puerto = leerPuerto(valor);

    // Assert
    expect(puerto).toBe(4000);
  });

  test('rechaza un valor que no es un puerto válido', () => {
    // Arrange
    const valor = 'abc';

    // Act
    const accion = () => leerPuerto(valor);

    // Assert
    expect(accion).toThrow('La variable PORT debe ser un número entre 1 y 65535');
  });
});

describe('leerOrigenFrontend', () => {
  test('usa http://localhost:5173 cuando ORIGEN_FRONTEND no está definida', () => {
    // Arrange
    const valor = undefined;

    // Act
    const origen = leerOrigenFrontend(valor);

    // Assert
    expect(origen).toBe('http://localhost:5173');
  });
});
