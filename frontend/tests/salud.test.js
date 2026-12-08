// SCRUM-68: Pruebas unitarias de consultarSalud(). fetch se reemplaza por un doble
// de prueba, así que no se necesita el backend. Cada prueba sigue el patrón AAA:
// Arrange (preparar la respuesta falsa), Act (consultar) y Assert (verificar).
import { afterEach, expect, test, vi } from 'vitest';
import { consultarSalud, RUTA_SALUD } from '../src/shared/salud.js';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

const respuesta = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo });

test('con una respuesta 2xx informa conexión y muestra el mensaje del backend', async () => {
  const fetchMock = vi.fn().mockResolvedValue(respuesta(200, { mensaje: 'pong' }));
  vi.stubGlobal('fetch', fetchMock);

  const resultado = await consultarSalud();

  expect(resultado).toEqual({ conectado: true, detalle: 'pong' });
  expect(fetchMock.mock.calls[0][0]).toBe(RUTA_SALUD);
});

test('acepta una respuesta 2xx sin cuerpo JSON', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204, json: async () => { throw new SyntaxError(); } }));

  expect(await consultarSalud()).toEqual({ conectado: true, detalle: null });
});

test('si el backend todavía no tiene la ruta, lo explica (404)', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(404, {})));

  const resultado = await consultarSalud();

  expect(resultado.conectado).toBe(false);
  expect(resultado.detalle).toBe('El backend respondió, pero todavía no tiene la ruta /api/salud.');
});

test('con el backend apagado detrás del proxy (502 sin JSON) informa que no hay respuesta', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => { throw new SyntaxError(); } }));

  expect(await consultarSalud()).toEqual({ conectado: false, detalle: 'No hay respuesta del backend. Comprueba que esté iniciado.' });
});

test('si fetch falla por red, informa la falta de respuesta sin lanzar errores', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

  const resultado = await consultarSalud();

  expect(resultado).toEqual({ conectado: false, detalle: 'No hay respuesta del servidor. Comprueba que el backend esté iniciado.' });
});

test('si el servidor no responde a tiempo, cancela la consulta', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn((ruta, opciones) => new Promise((resolve, reject) => {
    opciones.signal.addEventListener('abort', () => reject(new DOMException('Cancelada', 'AbortError')));
  })));

  const promesa = consultarSalud({ tiempoLimiteMs: 1000 });
  await vi.advanceTimersByTimeAsync(1000);

  expect(await promesa).toEqual({ conectado: false, detalle: 'El servidor tardó demasiado en responder.' });
});
