// Pruebas unitarias de ServicioAutenticacion (TEST-02).
// El servicio recibe repositorios falsos y un reloj fijo, así que no hay servidor
// ni base de datos. El ejecutarEnTransaccion falso solo le pasa al trabajo un
// buscarEstado y un guardarEstado en memoria.
// Siguen la estructura Arrange, Act, Assert.

const ServicioAutenticacion = require('../../src/autenticacion/servicioAutenticacion');
const EstadoAutenticacion = require('../../src/autenticacion/estadoAutenticacion');
const { crearRelojFijo } = require('../../src/autenticacion/reloj');
const { ErrorEstadoInexistente } = require('../../src/autenticacion/erroresAutenticacion');

const AHORA = new Date('2026-12-10T15:00:00Z');
const FIN_BLOQUEO = new Date('2026-12-10T15:05:00Z');

// Usuario falso: solo lo que el servicio usa. verificarCredenciales es un jest.fn
// para poder revisar si el servicio llegó a comparar la contraseña.
function crearUsuarioFalso({ activo = true, credencialCorrecta = false } = {}) {
  return {
    usuarioId: 1,
    nombre: 'Kevin',
    nombreUsuario: 'kevin',
    estaActivo: () => activo,
    verificarCredenciales: jest.fn(async () => credencialCorrecta),
  };
}

function crearRepositorioUsuarioFalso(usuario) {
  return { buscarPorNombre: jest.fn(async () => usuario) };
}

// Repositorio de estado falso. Guarda una copia de lo último que se guardó
// para revisarlo en el Assert.
function crearRepositorioEstadoFalso(estadoInicial) {
  const falso = {
    guardado: null,
    buscarEstado: jest.fn(async () => estadoInicial),
    guardarEstado: jest.fn(async (usuarioId, estado) => {
      falso.guardado = {
        intentosFallidos: estado.intentosFallidos,
        bloqueadoHasta: estado.bloqueadoHasta,
      };
      return estado;
    }),
  };
  falso.ejecutarEnTransaccion = jest.fn(async (trabajo) => trabajo({
    buscarEstado: falso.buscarEstado,
    guardarEstado: falso.guardarEstado,
  }));
  return falso;
}

function crearServicio(usuario, repositorioEstado) {
  return new ServicioAutenticacion({
    repositorioUsuario: crearRepositorioUsuarioFalso(usuario),
    repositorioEstado,
    reloj: crearRelojFijo(AHORA),
  });
}

describe('ServicioAutenticacion.autenticar', () => {
  test('el quinto fallo devuelve BLOQUEO_ACTIVADO y guarda 5 fallos con el fin del bloqueo', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ credencialCorrecta: false });
    const repositorioEstado = crearRepositorioEstadoFalso(new EstadoAutenticacion({ intentosFallidos: 4 }));
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const resultado = await servicio.autenticar('kevin', 'mala');

    // Assert
    expect(resultado.autenticado).toBe(false);
    expect(resultado.codigo).toBe('BLOQUEO_ACTIVADO');
    expect(resultado.mensaje).toBe('Acceso bloqueado por 5 minutos');
    expect(repositorioEstado.guardado.intentosFallidos).toBe(5);
    expect(repositorioEstado.guardado.bloqueadoHasta.getTime()).toBe(FIN_BLOQUEO.getTime());
  });

  test('con un bloqueo vigente devuelve BLOQUEO_VIGENTE sin revisar la contraseña ni guardar nada', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ credencialCorrecta: true });
    const estadoBloqueado = new EstadoAutenticacion({ intentosFallidos: 5, bloqueadoHasta: FIN_BLOQUEO });
    const repositorioEstado = crearRepositorioEstadoFalso(estadoBloqueado);
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const resultado = await servicio.autenticar('kevin', 'correcta');

    // Assert
    expect(resultado.codigo).toBe('BLOQUEO_VIGENTE');
    expect(usuario.verificarCredenciales).not.toHaveBeenCalled();
    expect(repositorioEstado.guardarEstado).not.toHaveBeenCalled();
  });

  test('con la contraseña correcta devuelve AUTENTICACION_EXITOSA y reinicia el contador', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ credencialCorrecta: true });
    const repositorioEstado = crearRepositorioEstadoFalso(new EstadoAutenticacion({ intentosFallidos: 3 }));
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const resultado = await servicio.autenticar('kevin', 'correcta');

    // Assert
    expect(resultado.autenticado).toBe(true);
    expect(resultado.codigo).toBe('AUTENTICACION_EXITOSA');
    expect(resultado.usuario).toBe(usuario);
    expect(repositorioEstado.guardado.intentosFallidos).toBe(0);
    expect(repositorioEstado.guardado.bloqueadoHasta).toBeNull();
  });

  test('un fallo antes del quinto devuelve CREDENCIALES_INCORRECTAS y suma uno', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ credencialCorrecta: false });
    const repositorioEstado = crearRepositorioEstadoFalso(new EstadoAutenticacion({ intentosFallidos: 2 }));
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const resultado = await servicio.autenticar('kevin', 'mala');

    // Assert
    expect(resultado.codigo).toBe('CREDENCIALES_INCORRECTAS');
    expect(repositorioEstado.guardado.intentosFallidos).toBe(3);
    expect(repositorioEstado.guardado.bloqueadoHasta).toBeNull();
  });

  test('un fallo después de que terminó el bloqueo empieza un ciclo nuevo (RN-07)', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ credencialCorrecta: false });
    const bloqueoVencido = new Date('2026-12-10T14:59:00Z');
    const repositorioEstado = crearRepositorioEstadoFalso(
      new EstadoAutenticacion({ intentosFallidos: 5, bloqueadoHasta: bloqueoVencido })
    );
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const resultado = await servicio.autenticar('kevin', 'mala');

    // Assert
    expect(resultado.codigo).toBe('CREDENCIALES_INCORRECTAS');
    expect(repositorioEstado.guardado.intentosFallidos).toBe(1);
    expect(repositorioEstado.guardado.bloqueadoHasta).toBeNull();
  });

  test('un usuario que no existe recibe CREDENCIALES_INCORRECTAS sin abrir la transacción (RN-08)', async () => {
    // Arrange
    const repositorioEstado = crearRepositorioEstadoFalso(new EstadoAutenticacion());
    const servicio = crearServicio(null, repositorioEstado);

    // Act
    const resultado = await servicio.autenticar('no_existe', 'cualquiera');

    // Assert
    expect(resultado.codigo).toBe('CREDENCIALES_INCORRECTAS');
    expect(repositorioEstado.ejecutarEnTransaccion).not.toHaveBeenCalled();
  });

  test('un usuario inactivo recibe CREDENCIALES_INCORRECTAS sin abrir la transacción ni revisar la contraseña (RN-08)', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ activo: false, credencialCorrecta: true });
    const repositorioEstado = crearRepositorioEstadoFalso(new EstadoAutenticacion());
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const resultado = await servicio.autenticar('kevin', 'correcta');

    // Assert
    expect(resultado.codigo).toBe('CREDENCIALES_INCORRECTAS');
    expect(repositorioEstado.ejecutarEnTransaccion).not.toHaveBeenCalled();
    expect(usuario.verificarCredenciales).not.toHaveBeenCalled();
  });

  test('si falla la base de datos al guardar, el error se propaga y no se concede acceso', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ credencialCorrecta: true });
    const repositorioEstado = crearRepositorioEstadoFalso(new EstadoAutenticacion());
    const errorBaseDatos = new Error('Se perdió la conexión con PostgreSQL');
    repositorioEstado.guardarEstado.mockRejectedValue(errorBaseDatos);
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const autenticar = servicio.autenticar('kevin', 'correcta');

    // Assert
    await expect(autenticar).rejects.toBe(errorBaseDatos);
  });

  test('si el usuario no tiene registro de estado, lanza ErrorEstadoInexistente', async () => {
    // Arrange
    const usuario = crearUsuarioFalso({ credencialCorrecta: true });
    const repositorioEstado = crearRepositorioEstadoFalso(null);
    const servicio = crearServicio(usuario, repositorioEstado);

    // Act
    const autenticar = servicio.autenticar('kevin', 'correcta');

    // Assert
    await expect(autenticar).rejects.toBeInstanceOf(ErrorEstadoInexistente);
    expect(usuario.verificarCredenciales).not.toHaveBeenCalled();
  });
});
