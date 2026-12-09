// Pruebas unitarias de Usuario (TEST-01).
// No usan servidor ni base de datos: el hash se genera aquí con bcryptjs
// a partir de una contraseña inventada para la prueba.
// Siguen la estructura Arrange, Act, Assert.

const bcrypt = require('bcryptjs');
const Usuario = require('../../src/autenticacion/usuario');
const { ErrorAutenticacion } = require('../../src/autenticacion/erroresAutenticacion');

const CLAVE_DE_PRUEBA = 'clave-solo-para-pruebas';
let hashDePrueba;

function crearUsuario(datos) {
  return new Usuario({
    usuarioId: 1,
    nombre: 'Usuario de prueba',
    nombreUsuario: 'prueba',
    credencialHash: hashDePrueba,
    activo: true,
    ...datos,
  });
}

beforeAll(async () => {
  // Mismo factor de costo que los datos de prueba (ADR-0005).
  hashDePrueba = await bcrypt.hash(CLAVE_DE_PRUEBA, 10);
});

describe('Usuario.verificarCredenciales', () => {
  test('devuelve true cuando la contraseña coincide con el hash', async () => {
    // Arrange
    const usuario = crearUsuario();

    // Act
    const coincide = await usuario.verificarCredenciales(CLAVE_DE_PRUEBA);

    // Assert
    expect(coincide).toBe(true);
  });

  test('devuelve false cuando la contraseña no coincide', async () => {
    // Arrange
    const usuario = crearUsuario();

    // Act
    const coincide = await usuario.verificarCredenciales('otra-clave');

    // Assert
    expect(coincide).toBe(false);
  });

  test('lanza ErrorAutenticacion si el hash guardado no tiene formato de bcrypt', async () => {
    // Arrange
    const usuario = crearUsuario({ credencialHash: 'no-es-un-hash' });

    // Act
    const verificar = usuario.verificarCredenciales(CLAVE_DE_PRUEBA);

    // Assert
    await expect(verificar).rejects.toBeInstanceOf(ErrorAutenticacion);
  });
});

describe('Usuario.estaActivo', () => {
  test('devuelve true para una cuenta activa y false para una inactiva (RN-08)', () => {
    // Arrange
    const activo = crearUsuario({ activo: true });
    const inactivo = crearUsuario({ activo: false });

    // Act
    const resultadoActivo = activo.estaActivo();
    const resultadoInactivo = inactivo.estaActivo();

    // Assert
    expect(resultadoActivo).toBe(true);
    expect(resultadoInactivo).toBe(false);
  });
});

describe('Usuario como JSON', () => {
  test('el hash de la contraseña no aparece al convertir el usuario a JSON', () => {
    // Arrange
    const usuario = crearUsuario();

    // Act
    const json = JSON.stringify(usuario);

    // Assert
    expect(json).not.toContain(hashDePrueba);
    expect(json).not.toContain('credencialHash');
  });
});
