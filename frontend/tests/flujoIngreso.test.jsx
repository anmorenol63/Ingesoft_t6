// SCRUM-71: Archivo reescrito. Antes probaba la sesión, la página de inicio y el
// cierre de sesión, que se eliminaron por la decisión D7. Ahora verifica, con la
// aplicación completa (App), lo que el usuario ve en cada resultado (FE-04).
// El backend se simula con un fetch que responde según la ruta.
import React from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const USUARIO = { usuarioId: 1, nombre: 'Laura Regente', rol: 'Regente de farmacia' };
const respuesta = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo });
const exito = respuesta(200, { autenticado: true, codigo: 'AUTENTICACION_EXITOSA', mensaje: 'Autenticación exitosa', usuario: USUARIO });
const rechazo = respuesta(401, { autenticado: false, codigo: 'CREDENCIALES_INCORRECTAS', mensaje: 'Credenciales incorrectas', usuario: null });

// Las respuestas del login se entregan en orden (la última se repite).
function simularBackend(respuestasLogin) {
  const pendientes = [...respuestasLogin];
  const fetchMock = vi.fn(async (url, opciones = {}) => {
    if (url === '/api/autenticacion/login' && opciones.method === 'POST') {
      return pendientes.length > 1 ? pendientes.shift() : pendientes[0];
    }
    if (url === '/api/salud') return respuesta(200, { mensaje: 'pong' });
    return respuesta(404, { mensaje: 'Recurso desconocido.' });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function iniciarSesion(usuario = 'regente01', clave = 'RegenteDemo2026!') {
  const campoUsuario = await screen.findByLabelText('Usuario');
  await userEvent.clear(campoUsuario);
  await userEvent.type(campoUsuario, usuario);
  await userEvent.clear(screen.getByLabelText('Contraseña'));
  await userEvent.type(screen.getByLabelText('Contraseña'), clave);
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
}

describe('FE-04 · Resultados de la autenticación en la aplicación', () => {
  test('al abrir la aplicación no consulta ninguna sesión: solo comprueba /api/salud', async () => {
    const fetchMock = simularBackend([exito]);
    render(<App />);
    await screen.findByText('Servidor conectado');
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/salud']);
    expect(screen.getByLabelText('Usuario')).toBeTruthy();
  });

  test('una autenticación exitosa muestra "Autenticación exitosa" y el nombre, sin cargar otra página', async () => {
    const fetchMock = simularBackend([exito]);
    render(<App />);
    await iniciarSesion();

    const estado = await screen.findByRole('status');
    expect(estado.textContent).toContain('Autenticación exitosa');
    expect(estado.textContent).toContain('Bienvenido, Laura Regente.');
    expect(document.activeElement.textContent).toBe('Autenticación exitosa');
    expect(screen.queryByLabelText('Contraseña')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    const rutas = fetchMock.mock.calls.map(([url]) => url);
    expect(rutas).not.toContain('/api/inicio');
    expect(rutas.filter(url => url === '/api/autenticacion/login')).toHaveLength(1);
  });

  test('sin nombre en la respuesta muestra un texto genérico de ingreso', async () => {
    simularBackend([respuesta(200, { autenticado: true, codigo: 'AUTENTICACION_EXITOSA', mensaje: 'Autenticación exitosa', usuario: null })]);
    render(<App />);
    await iniciarSesion();
    expect((await screen.findByRole('status')).textContent).toContain('Ingresaste correctamente al sistema.');
  });

  test('"Iniciar sesión con otra cuenta" vuelve al formulario vacío', async () => {
    simularBackend([exito]);
    render(<App />);
    await iniciarSesion();
    await userEvent.click(await screen.findByRole('button', { name: 'Iniciar sesión con otra cuenta' }));

    expect(screen.getByLabelText('Usuario').value).toBe('');
    expect(screen.getByLabelText('Contraseña').value).toBe('');
    expect(screen.queryByText('Autenticación exitosa')).toBeNull();
  });

  test('credenciales incorrectas muestran título, mensaje del backend y ayuda', async () => {
    simularBackend([rechazo]);
    render(<App />);
    await iniciarSesion('regente01', 'incorrecta');

    const aviso = await screen.findByRole('alert');
    expect(aviso.textContent).toContain('No se pudo iniciar sesión');
    expect(aviso.textContent).toContain('Credenciales incorrectas');
    expect(aviso.textContent).toContain('Revisa tu usuario y tu contraseña.');
  });

  test('el quinto fallo y el bloqueo vigente se muestran con títulos distintos', async () => {
    simularBackend([
      respuesta(423, { autenticado: false, codigo: 'ACCESO_BLOQUEADO', mensaje: 'Acceso bloqueado por 5 minutos', usuario: null }),
      respuesta(423, { autenticado: false, codigo: 'BLOQUEO_VIGENTE', mensaje: 'Bloqueo temporal vigente', usuario: null })
    ]);
    render(<App />);

    await iniciarSesion('regente01', 'incorrecta');
    const quinto = await screen.findByRole('alert');
    expect(quinto.textContent).toContain('Cuenta bloqueada temporalmente');
    expect(quinto.textContent).toContain('Acceso bloqueado por 5 minutos');
    expect(quinto.className).toContain('notice-bloqueo-activado');

    await iniciarSesion('regente01', 'RegenteDemo2026!');
    const vigente = await screen.findByRole('alert');
    expect(vigente.textContent).toContain('Tu cuenta sigue bloqueada');
    expect(vigente.textContent).toContain('Bloqueo temporal vigente');
    expect(vigente.textContent).toContain('Espera a que termine el bloqueo');
    expect(vigente.className).toContain('notice-bloqueo-vigente');
  });

  test('un error técnico muestra un mensaje apropiado y permite reintentar', async () => {
    const fetchMock = simularBackend([
      respuesta(500, { autenticado: false, codigo: 'ERROR_INTERNO', mensaje: 'No se pudo completar la operación. Intenta nuevamente.', usuario: null }),
      exito
    ]);
    render(<App />);
    await iniciarSesion();

    const aviso = await screen.findByRole('alert');
    expect(aviso.textContent).toContain('Error técnico');
    expect(aviso.textContent).toContain('No se pudo completar la operación.');
    expect(aviso.textContent).toContain('Si el problema continúa, avisa al administrador del sistema.');
    expect(aviso.textContent).not.toMatch(/stack|SQL|Error:/);

    await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
    expect(await screen.findByText('Autenticación exitosa')).toBeTruthy();
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/autenticacion/login')).toHaveLength(2);
  });

  test('un rechazo seguido de un éxito no deja avisos anteriores', async () => {
    simularBackend([rechazo, exito]);
    render(<App />);
    await iniciarSesion('regente01', 'incorrecta');
    await screen.findByRole('alert');
    await iniciarSesion();

    expect(await screen.findByText('Autenticación exitosa')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
