import { afterEach, describe, expect, test, vi } from 'vitest';
import { enviarCredenciales, ESTADO_TIEMPO_AGOTADO, solicitar, TIEMPO_LIMITE_LOGIN_MS } from '../src/autenticacion/apiAutenticacion.js';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

test('sin tiempoLimiteMs no se agrega señal de cancelación (las demás pantallas no cambian)', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ estado: 'ok' }) });
  vi.stubGlobal('fetch', fetchMock);
  expect(await solicitar('/inicio')).toEqual({ estado: 'ok' });
  expect(fetchMock.mock.calls[0][1].signal).toBeUndefined();
  expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('tiempoLimiteMs');
});

test('con tiempoLimiteMs cancela la solicitud y lanza un error 408', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn((ruta, opciones) => new Promise((resolve, reject) => {
    opciones.signal.addEventListener('abort', () => reject(new DOMException('Cancelada', 'AbortError')));
  })));
  const promesa = solicitar('/login', { method: 'POST', tiempoLimiteMs: 1000 });
  const resultado = expect(promesa).rejects.toMatchObject({
    status: ESTADO_TIEMPO_AGOTADO, message: 'El servidor tardó demasiado en responder. Intenta nuevamente.'
  });
  await vi.advanceTimersByTimeAsync(1000);
  await resultado;
});

test('una respuesta a tiempo no se cancela después', async () => {
  vi.useFakeTimers();
  let senal;
  vi.stubGlobal('fetch', vi.fn(async (ruta, opciones) => {
    senal = opciones.signal;
    return { ok: true, json: async () => ({ autenticado: true }) };
  }));
  expect(await solicitar('/login', { tiempoLimiteMs: 1000 })).toEqual({ autenticado: true });
  await vi.advanceTimersByTimeAsync(5000);
  expect(senal.aborted).toBe(false);
});

// SCRUM-79: El plan nuevo inserta "Validar la documentación de la API" como FE-03,
// así que la integración con la API pasa a ser FE-04 y los resultados, FE-05.
describe('FE-04 · Integración del formulario con la API', () => {
  const responder = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo });

  test('envía nombreUsuario y credencial a POST /api/autenticacion/login, con tiempo límite', async () => {
    const fetchMock = vi.fn().mockResolvedValue(responder(200, { autenticado: true, codigo: 'AUTENTICACION_EXITOSA', mensaje: 'Autenticación exitosa', usuario: { nombre: 'Regente' } }));
    vi.stubGlobal('fetch', fetchMock);

    await enviarCredenciales({ nombreUsuario: 'regente01', credencial: 'clave' });

    const [url, opciones] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/autenticacion/login');
    expect(opciones.method).toBe('POST');
    expect(opciones.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(opciones.body)).toEqual({ nombreUsuario: 'regente01', credencial: 'clave' });
    expect(opciones.signal).toBeDefined();
    expect(TIEMPO_LIMITE_LOGIN_MS).toBe(15000);
  });

  test('una respuesta exitosa se convierte en un resultado de tipo "exito" con el usuario', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(responder(200, { autenticado: true, codigo: 'AUTENTICACION_EXITOSA', mensaje: 'Autenticación exitosa', usuario: { nombre: 'Regente' } })));

    const resultado = await enviarCredenciales({ nombreUsuario: 'regente01', credencial: 'clave' });

    expect(resultado).toMatchObject({ tipo: 'exito', codigo: 'AUTENTICACION_EXITOSA', mensaje: 'Autenticación exitosa', usuario: { nombre: 'Regente' } });
  });

  test.each([
    [401, 'CREDENCIALES_INCORRECTAS', 'Credenciales incorrectas', 'credenciales'],
    [423, 'BLOQUEO_ACTIVADO', 'Acceso bloqueado por 5 minutos', 'bloqueo-activado'],
    [423, 'BLOQUEO_VIGENTE', 'Bloqueo temporal vigente', 'bloqueo-vigente'],
    [400, 'SOLICITUD_INVALIDA', 'Los datos enviados no son válidos.', 'datos'],
    [500, 'ERROR_INTERNO', 'No se pudo completar la operación. Intenta nuevamente.', 'servidor']
  ])('un rechazo %i con código %s se devuelve como resultado, sin lanzar errores', async (status, codigo, mensaje, tipo) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(responder(status, { autenticado: false, codigo, mensaje, usuario: null })));

    const resultado = await enviarCredenciales({ nombreUsuario: 'regente01', credencial: 'mala' });

    expect(resultado).toMatchObject({ tipo, codigo, mensaje, usuario: null });
  });

  test('sin conexión con el servidor devuelve un resultado de tipo "conexion"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const resultado = await enviarCredenciales({ nombreUsuario: 'regente01', credencial: 'clave' });

    expect(resultado.tipo).toBe('conexion');
    expect(resultado.mensaje).toBe('No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.');
  });

  test('si el servidor no responde a tiempo devuelve un resultado de tipo "servidor"', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((ruta, opciones) => new Promise((resolve, reject) => {
      opciones.signal.addEventListener('abort', () => reject(new DOMException('Cancelada', 'AbortError')));
    })));

    const promesa = enviarCredenciales({ nombreUsuario: 'regente01', credencial: 'clave' });
    await vi.advanceTimersByTimeAsync(TIEMPO_LIMITE_LOGIN_MS);
    const resultado = await promesa;

    expect(resultado.tipo).toBe('servidor');
    expect(resultado.mensaje).toBe('El servidor tardó demasiado en responder. Intenta nuevamente.');
  });

  test('con el backend apagado detrás del proxy (502 sin JSON) devuelve un mensaje legible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => { throw new SyntaxError(); } }));

    const resultado = await enviarCredenciales({ nombreUsuario: 'regente01', credencial: 'clave' });

    expect(resultado.tipo).toBe('servidor');
    expect(resultado.mensaje).toBe('El servidor no está disponible en este momento. Intenta nuevamente.');
  });
});
