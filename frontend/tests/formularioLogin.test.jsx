import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormularioLogin } from '../src/autenticacion/formularioLogin.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('envía credenciales y comunica éxito al contenedor', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ autenticado: true }) });
  vi.stubGlobal('fetch', fetchMock);
  const alIngresar = vi.fn();
  render(<FormularioLogin alIngresar={alIngresar} />);
  await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ nombreUsuario: 'regente01', credencial: 'clave' });
  expect(alIngresar).toHaveBeenCalledOnce();
});

test('muestra bloqueo del servidor y permite que el backend decida el siguiente intento', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 423, json: async () => ({
    mensaje: 'Bloqueo temporal vigente', horaServidor: '2026-11-12T12:00:00Z', bloqueadoHasta: '2026-11-12T12:05:00Z'
  }) }));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await userEvent.type(screen.getByLabelText('Usuario'), 'auxiliar01');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  // SCRUM-51: El aviso ahora tiene un título además del mensaje del backend.
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('Bloqueo temporal vigente');
  expect(aviso.className).toContain('notice-bloqueo');
  expect(screen.getByRole('status').textContent).toContain('5 min');
  expect(screen.getByRole('button').disabled).toBe(false);
});

test('no envía la solicitud si los campos están vacíos y muestra un mensaje por campo', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(fetchMock).not.toHaveBeenCalled();
  expect(screen.getByText('Ingresa tu nombre de usuario.')).toBeTruthy();
  expect(screen.getByText('Ingresa tu contraseña.')).toBeTruthy();
  expect(screen.getByLabelText('Usuario').getAttribute('aria-invalid')).toBe('true');
  expect(document.activeElement).toBe(screen.getByLabelText('Usuario'));
});

test('rechaza un usuario escrito solo con espacios sin llamar a la API', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await userEvent.type(screen.getByLabelText('Usuario'), '   ');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(fetchMock).not.toHaveBeenCalled();
  expect(screen.getByText('Ingresa tu nombre de usuario.')).toBeTruthy();
});

test('borra el error al corregir el campo y envía el usuario sin espacios externos', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ autenticado: true }) });
  vi.stubGlobal('fetch', fetchMock);
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  await userEvent.type(screen.getByLabelText('Usuario'), '  regente01 ');
  expect(screen.queryByText('Ingresa tu nombre de usuario.')).toBeNull();
  expect(document.activeElement).toBe(screen.getByLabelText('Usuario'));
  await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ nombreUsuario: 'regente01', credencial: 'clave' });
});

// SCRUM-51: Pruebas de los mensajes de error y bloqueo que llegan del backend.
async function enviarCredenciales() {
  await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
}

test('muestra el mensaje del backend cuando las credenciales son incorrectas (401)', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({
    autenticado: false, mensaje: 'Usuario o contraseña incorrectos.', usuario: null
  }) }));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('No se pudo iniciar sesión');
  expect(aviso.textContent).toContain('Usuario o contraseña incorrectos.');
  expect(aviso.className).toContain('notice-credenciales');
  expect(screen.queryByRole('status')).toBeNull();
});

test('muestra el aviso de bloqueo del quinto fallo con el tiempo restante (423)', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 423, json: async () => ({
    autenticado: false, mensaje: 'Acceso bloqueado temporalmente por cinco minutos.', usuario: null,
    bloqueadoHasta: '2026-11-12T12:05:00Z', horaServidor: '2026-11-12T12:00:00Z'
  }) }));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('Acceso bloqueado temporalmente');
  expect(aviso.textContent).toContain('Acceso bloqueado temporalmente por cinco minutos.');
  expect(screen.getByRole('status').textContent).toContain('5 min');
});

test('muestra el mensaje del servidor cuando hay un error interno (503)', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({
    mensaje: 'No se pudo completar la operación. Intenta nuevamente.'
  }) }));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('Error del servidor');
  expect(aviso.textContent).toContain('No se pudo completar la operación. Intenta nuevamente.');
});

test('usa un mensaje legible si la respuesta no es JSON (backend apagado detrás del proxy)', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => {
    throw new SyntaxError('Unexpected end of JSON input');
  } }));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('El servidor no está disponible en este momento.');
  expect(aviso.textContent).not.toContain('Unexpected');
});

test('informa la falta de conexión cuando fetch no obtiene respuesta', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('Sin conexión con el servidor');
  expect(aviso.textContent).toContain('No se pudo conectar con el servidor.');
});

test('un rechazo posterior al bloqueo borra el contador anterior', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 423, json: async () => ({ mensaje: 'Bloqueado',
      bloqueadoHasta: '2026-11-12T12:05:00Z', horaServidor: '2026-11-12T12:00:00Z' }) })
    .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ mensaje: 'Usuario o contraseña incorrectos.' }) });
  vi.stubGlobal('fetch', fetchMock);
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  expect(await screen.findByRole('status')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect((await screen.findByRole('alert')).textContent).toContain('Usuario o contraseña incorrectos.');
  expect(screen.queryByRole('status')).toBeNull();
});
