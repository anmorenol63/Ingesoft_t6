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
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Bloqueo temporal vigente');
  expect(screen.getByRole('status').textContent).toContain('5 min');
  expect(screen.getByRole('button').disabled).toBe(false);
});

// SCRUM-50: Pruebas de la validación de campos y del control del envío.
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
