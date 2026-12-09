// Pruebas de integración de los repositorios contra PostgreSQL (TEST-03).
// Usan la base inventario_test (Jest pone NODE_ENV=test) y revisan lo que
// realmente quedó guardado en las tablas. Siguen la estructura Arrange, Act, Assert.
//
// Antes de las pruebas se crean las tablas con la migración y, antes de cada
// prueba, se cargan los cinco usuarios de database/datos-prueba/001_usuarios_prueba.sql.

const fs = require('node:fs');
const path = require('node:path');

const { configuracion } = require('../../src/config/configuracion');
const { consultar, cerrarConexiones } = require('../../src/config/baseDatos');
const { buscarPorNombre } = require('../../src/autenticacion/repositorioUsuario');
const { ejecutarEnTransaccion } = require('../../src/autenticacion/repositorioEstadoAutenticacion');
const EstadoAutenticacion = require('../../src/autenticacion/estadoAutenticacion');
const { ErrorEstadoInexistente } = require('../../src/autenticacion/erroresAutenticacion');

const CARPETA_DATABASE = path.join(__dirname, '..', '..', '..', 'database');
const MIGRACION = path.join(CARPETA_DATABASE, 'migrations', '001_crear_tablas_autenticacion.sql');
const DATOS_PRUEBA = path.join(CARPETA_DATABASE, 'datos-prueba', '001_usuarios_prueba.sql');

// Identificadores que deja 001_usuarios_prueba.sql (RESTART IDENTITY).
const ID_KEVIN = 1;
const ID_ANTONIO = 2;
const ID_INEXISTENTE = 999;

// Hora fija para que las pruebas den siempre el mismo resultado.
const AHORA = new Date('2026-12-10T15:00:00Z');
const FIN_BLOQUEO = new Date('2026-12-10T15:05:00Z');

function leerSql(ruta) {
  return fs.readFileSync(ruta, 'utf8');
}

function esperar(milisegundos) {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// Lee la fila directamente, sin pasar por el repositorio.
async function leerFilaEstado(usuarioId) {
  const resultado = await consultar(
    'SELECT intentos_fallidos, bloqueado_hasta FROM estado_autenticacion WHERE usuario_id = $1',
    [usuarioId]
  );
  return resultado.rows[0];
}

async function ponerEstado(usuarioId, intentosFallidos, bloqueadoHasta) {
  await consultar(
    'UPDATE estado_autenticacion SET intentos_fallidos = $2, bloqueado_hasta = $3 WHERE usuario_id = $1',
    [usuarioId, intentosFallidos, bloqueadoHasta]
  );
}

beforeAll(async () => {
  // La migración borra las tablas, así que solo se deja correr sobre la base de pruebas.
  const resultado = await consultar('SELECT current_database() AS base_datos');
  const baseActual = resultado.rows[0].base_datos;
  if (baseActual !== configuracion.baseDatos.nombrePruebas) {
    throw new Error('Las pruebas de integración solo se ejecutan en ' +
      configuracion.baseDatos.nombrePruebas + ', no en ' + baseActual);
  }
  await consultar(leerSql(MIGRACION));
});

beforeEach(async () => {
  await consultar(leerSql(DATOS_PRUEBA));
});

afterAll(async () => {
  await cerrarConexiones();
});

describe('RepositorioUsuario.buscarPorNombre', () => {
  test('devuelve el usuario guardado cuando el nombre existe', async () => {
    // Arrange
    const nombreUsuario = 'antonio';

    // Act
    const usuario = await buscarPorNombre(nombreUsuario);

    // Assert
    expect(usuario).not.toBeNull();
    expect(usuario.usuarioId).toBe(ID_ANTONIO);
    expect(usuario.nombre).toBe('Antonio');
    expect(usuario.nombreUsuario).toBe('antonio');
    expect(usuario.estaActivo()).toBe(true);
  });

  test('devuelve null cuando el nombre no existe', async () => {
    // Arrange
    const nombreUsuario = 'no_existe';

    // Act
    const usuario = await buscarPorNombre(nombreUsuario);

    // Assert
    expect(usuario).toBeNull();
  });

  test('también devuelve un usuario inactivo, para que el servicio decida (RN-08)', async () => {
    // Arrange
    await consultar('UPDATE usuario SET activo = FALSE WHERE nombre_usuario = $1', ['usuario_prueba']);

    // Act
    const usuario = await buscarPorNombre('usuario_prueba');

    // Assert
    expect(usuario).not.toBeNull();
    expect(usuario.estaActivo()).toBe(false);
  });
});

describe('RepositorioEstadoAutenticacion', () => {
  test('guarda 5 fallos con la hora de fin del bloqueo y la recupera igual', async () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 5, bloqueadoHasta: FIN_BLOQUEO });

    // Act
    await ejecutarEnTransaccion((repositorio) => repositorio.guardarEstado(ID_KEVIN, estado));
    const recuperado = await ejecutarEnTransaccion((repositorio) => repositorio.buscarEstado(ID_KEVIN));

    // Assert
    const fila = await leerFilaEstado(ID_KEVIN);
    expect(fila.intentos_fallidos).toBe(5);
    expect(fila.bloqueado_hasta.getTime()).toBe(FIN_BLOQUEO.getTime());
    expect(recuperado.intentosFallidos).toBe(5);
    expect(recuperado.bloqueadoHasta.getTime()).toBe(FIN_BLOQUEO.getTime());
  });

  test('PostgreSQL rechaza intentos_fallidos = 6 y la fila queda sin cambios', async () => {
    // Arrange
    await ponerEstado(ID_KEVIN, 4, null);
    // Objeto plano: la entidad nunca pasa de 5, así que se arma el valor a mano.
    const estadoInvalido = { intentosFallidos: 6, bloqueadoHasta: FIN_BLOQUEO };

    // Act
    const guardar = ejecutarEnTransaccion((repositorio) => repositorio.guardarEstado(ID_KEVIN, estadoInvalido));

    // Assert
    await expect(guardar).rejects.toMatchObject({
      code: '23514',
      constraint: expect.stringMatching(/^ck_estado_autenticacion_/),
    });
    const fila = await leerFilaEstado(ID_KEVIN);
    expect(fila.intentos_fallidos).toBe(4);
    expect(fila.bloqueado_hasta).toBeNull();
  });

  test('dos intentos fallidos al mismo tiempo sobre un usuario con 3 fallos terminan en 5', async () => {
    // Arrange
    await ponerEstado(ID_KEVIN, 3, null);

    // Cada transacción lee, espera un poco con la fila tomada y guarda un fallo más.
    // Sin el FOR UPDATE las dos leerían 3 y el resultado final sería 4.
    function registrarUnFallo() {
      return ejecutarEnTransaccion(async (repositorio) => {
        const estado = await repositorio.buscarEstado(ID_KEVIN);
        await esperar(200);
        estado.registrarFallo(AHORA);
        return repositorio.guardarEstado(ID_KEVIN, estado);
      });
    }

    // Act
    await Promise.all([registrarUnFallo(), registrarUnFallo()]);

    // Assert
    const fila = await leerFilaEstado(ID_KEVIN);
    expect(fila.intentos_fallidos).toBe(5);
    expect(fila.bloqueado_hasta.getTime()).toBe(FIN_BLOQUEO.getTime());
  });

  test('un error dentro de la transacción deja la fila sin cambios y libera la conexión', async () => {
    // Arrange
    await ponerEstado(ID_KEVIN, 2, null);
    const errorSimulado = new Error('Falla simulada después de guardar');

    // Act
    const transaccion = ejecutarEnTransaccion(async (repositorio) => {
      await repositorio.guardarEstado(ID_KEVIN, new EstadoAutenticacion({ intentosFallidos: 3 }));
      throw errorSimulado;
    });

    // Assert
    await expect(transaccion).rejects.toBe(errorSimulado);
    const fila = await leerFilaEstado(ID_KEVIN);
    expect(fila.intentos_fallidos).toBe(2);
    expect(fila.bloqueado_hasta).toBeNull();

    // Si la fila hubiera quedado tomada, esta transacción se quedaría esperando.
    const estado = await ejecutarEnTransaccion((repositorio) => repositorio.buscarEstado(ID_KEVIN));
    expect(estado.intentosFallidos).toBe(2);
  });

  test('buscarEstado devuelve null y guardarEstado lanza ErrorEstadoInexistente si el usuario no tiene registro', async () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 1 });

    // Act
    const encontrado = await ejecutarEnTransaccion((repositorio) => repositorio.buscarEstado(ID_INEXISTENTE));
    const guardar = ejecutarEnTransaccion((repositorio) => repositorio.guardarEstado(ID_INEXISTENTE, estado));

    // Assert
    expect(encontrado).toBeNull();
    await expect(guardar).rejects.toBeInstanceOf(ErrorEstadoInexistente);
  });
});
