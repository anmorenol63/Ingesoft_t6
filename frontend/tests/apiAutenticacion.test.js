import { afterEach, expect, test, vi } from 'vitest';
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

// SCRUM-69: La petición del login ahora se arma en enviarCredenciales().
test('enviarCredenciales hace POST a /api/login solo con nombreUsuario y credencial, con tiempo límite', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ autenticado: true }) });
  vi.stubGlobal('fetch', fetchMock);

  const resultado = await enviarCredenciales({ nombreUsuario: 'regente01', credencial: 'clave' });

  const [url, opciones] = fetchMock.mock.calls[0];
  expect(resultado).toEqual({ autenticado: true });
  expect(url).toBe('/api/login');
  expect(opciones.method).toBe('POST');
  expect(JSON.parse(opciones.body)).toEqual({ nombreUsuario: 'regente01', credencial: 'clave' });
  expect(opciones.signal).toBeDefined();
  expect(TIEMPO_LIMITE_LOGIN_MS).toBe(15000);
});
