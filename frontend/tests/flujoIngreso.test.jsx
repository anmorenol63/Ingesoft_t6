// SCRUM-55: Archivo nuevo. Verifica el flujo de autenticación exitosa completo,
// renderizando App: pantalla de login → POST /api/login → GET /api/inicio →
// página de inicio. El backend se simula con un fetch que responde según la ruta.
import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const USUARIO = { usuarioId: 1, nombre: 'Laura Regente', rol: 'Regente de farmacia', permisos: [] };
const INICIO = { usuario: USUARIO, secciones: [{ permiso: 'REGISTRAR_PRODUCTO', titulo: 'Productos' }] };

function respuesta(status, cuerpo) {
  return { ok: status < 400, status, json: async () => cuerpo };
}

// Simula el backend. "rutas" asocia "MÉTODO /ruta" con una lista de respuestas
// que se entregan en orden (la última se repite). Avisos y chat devuelven listas vacías.
function simularBackend(rutas) {
  const pendientes = Object.fromEntries(Object.entries(rutas).map(([clave, lista]) => [clave, [...lista]]));
  const fetchMock = vi.fn(async (url, opciones = {}) => {
    const clave = `${opciones.method ?? 'GET'} ${url.replace(/^\/api/, '').split('?')[0]}`;
    const lista = pendientes[clave];
    if (!lista) return respuesta(200, { items: [], siguiente: null });
    return lista.length > 1 ? lista.shift() : lista[0];
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function rutasLlamadas(fetchMock) {
  return fetchMock.mock.calls.map(([url, opciones = {}]) => `${opciones.method ?? 'GET'} ${url}`)
    .filter(ruta => /\/api\/(login|inicio|logout)$/.test(ruta));
}

async function iniciarSesion(usuario = 'regente01', clave = 'RegenteDemo2026!') {
  await userEvent.type(await screen.findByLabelText('Usuario'), usuario);
  await userEvent.type(screen.getByLabelText('Contraseña'), clave);
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
}

test('con credenciales correctas carga la sesión y muestra la página de inicio', async () => {
  const fetchMock = simularBackend({
    'GET /inicio': [respuesta(401, { mensaje: 'Inicia sesión para continuar.' }), respuesta(200, INICIO)],
    'POST /login': [respuesta(200, { autenticado: true, mensaje: 'Acceso concedido.', usuario: USUARIO })]
  });
  render(<App />);
  await iniciarSesion();

  const saludo = await screen.findByRole('heading', { level: 1, name: 'Hola, Laura Regente' });
  // El formulario de login ya no está y no quedan avisos de error.
  expect(screen.queryByLabelText('Contraseña')).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
  // La página de inicio muestra la cuenta y la navegación que envió el backend.
  expect(screen.getByText('Regente de farmacia')).toBeTruthy();
  expect(within(screen.getByRole('navigation')).getByRole('button', { name: /Productos/ })).toBeTruthy();
  // El foco queda en el saludo.
  expect(document.activeElement).toBe(saludo);
  // Orden de las llamadas: sesión inicial (401) → login → carga de la sesión.
  expect(rutasLlamadas(fetchMock)).toEqual(['GET /api/inicio', 'POST /api/login', 'GET /api/inicio']);
  const login = fetchMock.mock.calls.find(([url]) => url === '/api/login');
  expect(JSON.parse(login[1].body)).toEqual({ nombreUsuario: 'regente01', credencial: 'RegenteDemo2026!' });
  expect(login[1].credentials).toBe('same-origin');
});

test('si el navegador no conserva la sesión después del login, lo informa en vez de quedarse callado', async () => {
  simularBackend({
    'GET /inicio': [respuesta(401, { mensaje: 'Inicia sesión para continuar.' })],
    'POST /login': [respuesta(200, { autenticado: true, usuario: USUARIO })]
  });
  render(<App />);
  await iniciarSesion();

  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('No se pudo abrir la sesión');
  expect(aviso.textContent).toContain('el navegador no conservó la sesión');
  // Sigue en el login, con la contraseña borrada y el formulario disponible.
  expect(screen.getByLabelText('Contraseña').value).toBe('');
  expect(screen.getByRole('button', { name: /Iniciar sesión/ }).disabled).toBe(false);
});

test('si la página de inicio falla después del login, muestra el error del servidor', async () => {
  simularBackend({
    'GET /inicio': [respuesta(401, {}), respuesta(503, { mensaje: 'No se pudo completar la operación. Intenta nuevamente.' })],
    'POST /login': [respuesta(200, { autenticado: true, usuario: USUARIO })]
  });
  render(<App />);
  await iniciarSesion();

  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('No se pudo abrir la sesión');
  expect(aviso.textContent).toContain('No se pudo completar la operación. Intenta nuevamente.');
  expect(screen.queryByRole('heading', { level: 1, name: /Hola/ })).toBeNull();
});

test('un login exitoso después de un bloqueo ya vencido entra sin avisos anteriores', async () => {
  simularBackend({
    'GET /inicio': [respuesta(401, {}), respuesta(200, INICIO)],
    'POST /login': [
      respuesta(401, { autenticado: false, mensaje: 'Usuario o contraseña incorrectos.' }),
      respuesta(200, { autenticado: true, usuario: USUARIO })
    ]
  });
  render(<App />);
  await iniciarSesion('regente01', 'incorrecta');
  expect((await screen.findByRole('alert')).textContent).toContain('Usuario o contraseña incorrectos.');

  await userEvent.clear(screen.getByLabelText('Contraseña'));
  await userEvent.type(screen.getByLabelText('Contraseña'), 'RegenteDemo2026!');
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Laura Regente' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('con una sesión vigente entra directo a inicio sin pedir credenciales', async () => {
  const fetchMock = simularBackend({ 'GET /inicio': [respuesta(200, INICIO)] });
  render(<App />);
  expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Laura Regente' })).toBeTruthy();
  expect(screen.queryByLabelText('Contraseña')).toBeNull();
  expect(rutasLlamadas(fetchMock)).toEqual(['GET /api/inicio']);
});

test('después de cerrar sesión vuelve al login con el formulario vacío', async () => {
  simularBackend({
    'GET /inicio': [respuesta(401, {}), respuesta(200, INICIO)],
    'POST /login': [respuesta(200, { autenticado: true, usuario: USUARIO })],
    'POST /logout': [respuesta(200, { mensaje: 'Sesión cerrada.' })]
  });
  render(<App />);
  await iniciarSesion();
  await screen.findByRole('heading', { level: 1, name: 'Hola, Laura Regente' });

  await userEvent.click(screen.getByRole('button', { name: /Cerrar sesión/ }));
  expect((await screen.findByLabelText('Usuario')).value).toBe('');
  expect(screen.getByLabelText('Contraseña').value).toBe('');
});
