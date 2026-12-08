// SCRUM-68: Pruebas del indicador de conexión dentro de la pantalla de login.
// El backend se simula con un fetch que responde según la ruta.
import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const respuesta = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo });

function simularBackend(salud) {
  const fetchMock = vi.fn(async url => {
    if (url === '/api/inicio') return respuesta(401, { mensaje: 'Inicia sesión para continuar.' });
    if (url === '/api/salud') return salud();
    return respuesta(404, {});
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const indicador = () => screen.getByTestId('estado-servidor');

test('al abrir el login consulta GET /api/salud y muestra la respuesta del backend', async () => {
  const fetchMock = simularBackend(async () => respuesta(200, { mensaje: 'pong' }));

  render(<App />);

  expect(await screen.findByText('Servidor conectado')).toBeTruthy();
  expect(indicador().textContent).toContain('pong');
  expect(fetchMock.mock.calls.map(([url]) => url)).toContain('/api/salud');
});

test('sin backend muestra "Sin conexión" y permite reintentar', async () => {
  let intentos = 0;
  simularBackend(async () => {
    intentos += 1;
    if (intentos === 1) throw new TypeError('Failed to fetch');
    return respuesta(200, { mensaje: 'pong' });
  });

  render(<App />);
  expect(await screen.findByText('Sin conexión con el servidor')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

  expect(await screen.findByText('Servidor conectado')).toBeTruthy();
  expect(intentos).toBe(2);
});

test('el indicador se anuncia sin usar role="status", reservado para el aviso de bloqueo', async () => {
  simularBackend(async () => respuesta(200, {}));

  render(<App />);
  await screen.findByText('Servidor conectado');

  expect(indicador().getAttribute('aria-live')).toBe('polite');
  expect(screen.queryByRole('status')).toBeNull();
});
