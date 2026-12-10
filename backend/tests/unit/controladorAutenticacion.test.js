// Prueba unitaria del controlador de autenticación (TEST-04).
// El controlador recibe un servicio falso y objetos req/res armados a mano,
// así se revisa solo cómo arma la respuesta HTTP, sin servidor ni base de datos.
// Siguen la estructura Arrange, Act, Assert.

const { crearControladorAutenticacion } = require('../../src/autenticacion/controladorAutenticacion');
const { ResultadoAutenticacion } = require('../../src/autenticacion/resultadoAutenticacion');

// Servicio falso que devuelve el resultado indicado.
function crearServicioFalso(resultado) {
  return { autenticar: jest.fn(async () => resultado) };
}

// res falso: status devuelve el mismo objeto para poder encadenar .json().
function crearRespuestaFalsa() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

function crearSolicitud(cuerpo) {
  return { body: cuerpo };
}

describe('ControladorAutenticacion.iniciarSesion', () => {
  test('éxito: responde 200 con AUTENTICACION_EXITOSA y sin el hash de la contraseña', async () => {
    // Arrange
    // El usuario trae el hash a propósito, para comprobar que el controlador no lo envía.
    const usuario = {
      usuarioId: 2,
      nombre: 'Antonio',
      nombreUsuario: 'antonio',
      credencialHash: '$2a$10$hashQueNuncaDebeSalirDelBackend',
    };
    const servicio = crearServicioFalso(ResultadoAutenticacion.exitoso(usuario));
    const controlador = crearControladorAutenticacion(servicio);
    const req = crearSolicitud({ nombreUsuario: 'antonio', credencial: 'clave' });
    const res = crearRespuestaFalsa();

    // Act
    await controlador.iniciarSesion(req, res);

    // Assert
    expect(servicio.autenticar).toHaveBeenCalledWith('antonio', 'clave');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      codigo: 'AUTENTICACION_EXITOSA',
      mensaje: 'Autenticación exitosa',
      usuario: { usuarioId: 2, nombre: 'Antonio', nombreUsuario: 'antonio' },
    });
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain('credencialHash');
  });

  test('rechazo: responde 423 con BLOQUEO_VIGENTE', async () => {
    // Arrange
    const servicio = crearServicioFalso(ResultadoAutenticacion.bloqueoVigente());
    const controlador = crearControladorAutenticacion(servicio);
    const req = crearSolicitud({ nombreUsuario: 'kevin', credencial: 'clave' });
    const res = crearRespuestaFalsa();

    // Act
    await controlador.iniciarSesion(req, res);

    // Assert
    expect(res.status).toHaveBeenCalledWith(423);
    expect(res.json).toHaveBeenCalledWith({
      codigo: 'BLOQUEO_VIGENTE',
      mensaje: 'Bloqueo temporal vigente',
    });
  });

  test('el quinto fallo responde 423 con BLOQUEO_ACTIVADO', async () => {
    // Arrange
    const servicio = crearServicioFalso(ResultadoAutenticacion.bloqueoActivado());
    const controlador = crearControladorAutenticacion(servicio);
    const req = crearSolicitud({ nombreUsuario: 'kevin', credencial: 'mala' });
    const res = crearRespuestaFalsa();

    // Act
    await controlador.iniciarSesion(req, res);

    // Assert
    expect(res.status).toHaveBeenCalledWith(423);
    expect(res.json).toHaveBeenCalledWith({
      codigo: 'BLOQUEO_ACTIVADO',
      mensaje: 'Acceso bloqueado por 5 minutos',
    });
  });

  test('credenciales incorrectas responde 401 con CREDENCIALES_INCORRECTAS', async () => {
    // Arrange
    const servicio = crearServicioFalso(ResultadoAutenticacion.credencialesIncorrectas());
    const controlador = crearControladorAutenticacion(servicio);
    const req = crearSolicitud({ nombreUsuario: 'edgar', credencial: 'mala' });
    const res = crearRespuestaFalsa();

    // Act
    await controlador.iniciarSesion(req, res);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      codigo: 'CREDENCIALES_INCORRECTAS',
      mensaje: 'Credenciales incorrectas',
    });
  });

  test.each([
    ['sin credencial', { nombreUsuario: 'kevin' }],
    ['con la credencial vacía', { nombreUsuario: 'kevin', credencial: '   ' }],
    ['con un campo extra', { nombreUsuario: 'kevin', credencial: 'clave', intentosFallidos: 0 }],
    ['sin cuerpo', undefined],
  ])('solicitud inválida (%s): responde 400 sin llamar al servicio', async (descripcion, cuerpo) => {
    // Arrange
    const servicio = crearServicioFalso(ResultadoAutenticacion.exitoso({}));
    const controlador = crearControladorAutenticacion(servicio);
    const req = crearSolicitud(cuerpo);
    const res = crearRespuestaFalsa();

    // Act
    await controlador.iniciarSesion(req, res);

    // Assert
    expect(servicio.autenticar).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      codigo: 'SOLICITUD_INVALIDA',
      mensaje: 'Debe ingresar el nombre de usuario y la contraseña',
    });
  });

  test('error del servicio: responde 500 con ERROR_INTERNO sin mostrar el detalle', async () => {
    // Arrange
    const servicio = { autenticar: jest.fn(async () => { throw new Error('Falla de PostgreSQL'); }) };
    const controlador = crearControladorAutenticacion(servicio);
    const req = crearSolicitud({ nombreUsuario: 'kevin', credencial: 'clave' });
    const res = crearRespuestaFalsa();
    // El controlador escribe el error en consola; aquí se silencia para no ensuciar la salida.
    const consola = jest.spyOn(console, 'error').mockImplementation(() => {});

    // Act
    await controlador.iniciarSesion(req, res);

    // Assert
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      codigo: 'ERROR_INTERNO',
      mensaje: 'No fue posible procesar la solicitud. Intente nuevamente',
    });
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain('PostgreSQL');
    expect(consola).toHaveBeenCalled();
    consola.mockRestore();
  });
});
