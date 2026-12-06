// SCRUM-56: Archivo nuevo. Pruebas de aceptación del frontend para el RF-03
// (CU-03, HU-04): bloqueo temporal de acceso por intentos fallidos.
//
// Cada prueba indica el criterio de aceptación (CA) y los pasos del flujo
// principal del CU-03 que verifica. Se renderiza la aplicación completa (App) y
// el backend se reemplaza por una simulación que aplica las mismas reglas que
// backend/src/autenticacion (servicioAutenticacion.js y estadoAutenticacion.js):
//   - 5 fallos consecutivos bloquean la cuenta durante 5 minutos (423);
//   - durante el bloqueo se responde 423 incluso con la contraseña correcta y
//     el bloqueo no se extiende;
//   - al vencer el bloqueo, el siguiente intento se evalúa desde cero;
//   - un acceso exitoso reinicia el contador de fallos.
// Se usan relojes falsos de Vitest para avanzar los 5 minutos sin esperarlos.
import React from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app.jsx';

const MAX_INTENTOS_FALLIDOS = 5;
const DURACION_BLOQUEO_MS = 5 * 60 * 1000;
const MENSAJE_RECHAZO = 'Usuario o contraseña incorrectos.';
const MENSAJE_BLOQUEO = 'Acceso bloqueado temporalmente por cinco minutos.';

const CUENTAS = {
  regente01: { clave: 'RegenteDemo2026!', usuario: { usuarioId: 1, nombre: 'Regente de demostración', rol: 'Regente de farmacia', permisos: [] } },
  auxiliar01: { clave: 'AuxiliarDemo2026!', usuario: { usuarioId: 2, nombre: 'Auxiliar de demostración', rol: 'Auxiliar de farmacia', permisos: [] } }
};

// Backend simulado con las reglas del RF-03. Guarda el estado por cuenta, como
// la tabla estado_autenticacion, y registra cada intento de login recibido.
function simularBackendRF03() {
  const estados = Object.fromEntries(Object.keys(CUENTAS).map(nombre => [nombre, { fallos: 0, bloqueadoHasta: null }]));
  const intentos = [];
  let sesion = null;

  const responder = (status, cuerpo) => ({ ok: status < 400, status, json: async () => cuerpo });

  function login({ nombreUsuario, credencial }) {
    const ahora = Date.now();
    intentos.push({ nombreUsuario, ahora });
    const cuenta = CUENTAS[nombreUsuario];
    if (!cuenta) return responder(401, { autenticado: false, mensaje: MENSAJE_RECHAZO, usuario: null });
    const estado = estados[nombreUsuario];
    const bloquear = () => responder(423, { autenticado: false, mensaje: MENSAJE_BLOQUEO, usuario: null,
      bloqueadoHasta: new Date(estado.bloqueadoHasta).toISOString(), horaServidor: new Date(ahora).toISOString() });

    if (estado.bloqueadoHasta && ahora < estado.bloqueadoHasta) return bloquear();
    if (credencial !== cuenta.clave) {
      if (estado.bloqueadoHasta) Object.assign(estado, { fallos: 0, bloqueadoHasta: null });
      estado.fallos += 1;
      if (estado.fallos === MAX_INTENTOS_FALLIDOS) {
        estado.bloqueadoHasta = ahora + DURACION_BLOQUEO_MS;
        return bloquear();
      }
      return responder(401, { autenticado: false, mensaje: MENSAJE_RECHAZO, usuario: null });
    }
    Object.assign(estado, { fallos: 0, bloqueadoHasta: null });
    sesion = cuenta.usuario;
    return responder(200, { autenticado: true, mensaje: 'Autenticación exitosa', usuario: cuenta.usuario });
  }

  const fetchMock = vi.fn(async (url, opciones = {}) => {
    const ruta = `${opciones.method ?? 'GET'} ${url}`;
    if (ruta === 'POST /api/login') return login(JSON.parse(opciones.body));
    if (ruta === 'GET /api/inicio') return sesion
      ? responder(200, { usuario: sesion, secciones: [] })
      : responder(401, { mensaje: 'Inicia sesión para continuar.' });
    if (ruta === 'POST /api/logout') { sesion = null; return responder(200, { mensaje: 'Sesión cerrada.' }); }
    return responder(200, { items: [], siguiente: null });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { intentos, estados };
}

let usuario;
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date('2026-11-12T15:00:00Z') });
  usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

async function avanzar(ms) {
  await act(async () => { vi.advanceTimersByTime(ms); });
}

// Escribe usuario y contraseña y envía el formulario (pasos 1 y 2 del CU-03).
async function intentar(nombreUsuario, credencial) {
  const campoUsuario = await screen.findByLabelText('Usuario');
  await usuario.clear(campoUsuario);
  await usuario.type(campoUsuario, nombreUsuario);
  const campoClave = screen.getByLabelText('Contraseña');
  await usuario.clear(campoClave);
  await usuario.type(campoClave, credencial);
  await usuario.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  await esperarRespuesta();
}

// Espera a que termine la solicitud: el botón deja de decir "Comprobando…".
// Si el login fue exitoso, el formulario desaparece y la espera también termina.
async function esperarRespuesta() {
  await waitFor(() => expect(screen.queryByRole('button', { name: /Comprobando/ })).toBeNull());
}

async function fallar(veces, nombreUsuario = 'regente01') {
  for (let i = 0; i < veces; i += 1) await intentar(nombreUsuario, `incorrecta-${i}`);
}

const reloj = () => screen.queryByRole('timer');
const aviso = () => screen.queryByRole('alert');

describe('RF-03 · CA-01 Bloqueo después de cinco intentos fallidos', () => {
  test('pasos 1-4: los cuatro primeros fallos se informan como credenciales incorrectas, sin bloqueo', async () => {
    const backend = simularBackendRF03();
    render(<App />);
    for (let i = 1; i <= 4; i += 1) {
      await intentar('regente01', `incorrecta-${i}`);
      expect(aviso().textContent).toContain(MENSAJE_RECHAZO);
      expect(aviso().className).toContain('notice-credenciales');
      expect(reloj()).toBeNull();
    }
    expect(backend.intentos).toHaveLength(4);
  });

  test('pasos 5-6: el quinto fallo muestra el bloqueo y el tiempo restante de 5 minutos', async () => {
    const backend = simularBackendRF03();
    render(<App />);
    await fallar(5);
    expect(aviso().className).toContain('notice-bloqueo');
    expect(aviso().textContent).toContain('Acceso bloqueado temporalmente');
    expect(aviso().textContent).toContain(MENSAJE_BLOQUEO);
    expect(reloj().textContent).toBe('5:00');
    expect(screen.getByRole('status').textContent).toMatch(/^Podrás volver a intentarlo hacia las /);
    expect(backend.intentos).toHaveLength(5);
  });
});

describe('RF-03 · CA-02 Duración del bloqueo', () => {
  test('el tiempo restante disminuye y llega a cero a los 5 minutos', async () => {
    simularBackendRF03();
    render(<App />);
    await fallar(5);
    await avanzar(60_000);
    expect(reloj().textContent).toBe('4:00');
    await avanzar(DURACION_BLOQUEO_MS - 60_000 - 1_000);
    expect(reloj().textContent).toBe('0:01');
    await avanzar(1_000);
    expect(reloj()).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('El tiempo de bloqueo terminó. Puedes volver a intentarlo.');
  });

  test('paso 8: pasados los 5 minutos, la contraseña correcta permite el acceso', async () => {
    simularBackendRF03();
    render(<App />);
    await fallar(5);
    await avanzar(DURACION_BLOQUEO_MS);
    await intentar('regente01', CUENTAS.regente01.clave);
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Regente de demostración' })).toBeTruthy();
  });

  test('pasados los 5 minutos, un nuevo fallo se cuenta desde cero y no vuelve a bloquear', async () => {
    simularBackendRF03();
    render(<App />);
    await fallar(5);
    await avanzar(DURACION_BLOQUEO_MS);
    await intentar('regente01', 'incorrecta-otra-vez');
    expect(aviso().textContent).toContain(MENSAJE_RECHAZO);
    expect(reloj()).toBeNull();
  });
});

describe('RF-03 · CA-03 Impedimento de acceso durante el bloqueo', () => {
  test('paso 7: con la contraseña correcta durante el bloqueo, no se permite el acceso', async () => {
    simularBackendRF03();
    render(<App />);
    await fallar(5);
    await avanzar(30_000);
    await intentar('regente01', CUENTAS.regente01.clave);
    expect(aviso().className).toContain('notice-bloqueo');
    expect(screen.queryByRole('heading', { level: 1, name: /Hola/ })).toBeNull();
    expect(screen.getByLabelText('Contraseña')).toBeTruthy();
  });

  test('un intento durante el bloqueo no reinicia el tiempo restante', async () => {
    simularBackendRF03();
    render(<App />);
    await fallar(5);
    await avanzar(2 * 60_000);
    await intentar('regente01', 'incorrecta');
    expect(reloj().textContent).toBe('3:00');
  });

  test('al volver a abrir la aplicación, el bloqueo informado por el servidor sigue vigente', async () => {
    simularBackendRF03();
    const { unmount } = render(<App />);
    await fallar(5);
    unmount();
    await avanzar(60_000);
    render(<App />);
    // La pantalla nueva no recuerda nada: el bloqueo vive en el servidor.
    expect(reloj()).toBeNull();
    await intentar('regente01', CUENTAS.regente01.clave);
    expect(aviso().className).toContain('notice-bloqueo');
    expect(reloj().textContent).toBe('4:00');
  });

  test('el bloqueo es de la cuenta: otra cuenta puede iniciar sesión', async () => {
    simularBackendRF03();
    render(<App />);
    await fallar(5);
    await intentar('auxiliar01', CUENTAS.auxiliar01.clave);
    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Auxiliar de demostración' })).toBeTruthy();
  });
});

describe('RF-03 · CA-04 Bloqueo por intentos consecutivos', () => {
  test('un acceso exitoso reinicia el conteo: cuatro fallos, éxito y cuatro fallos no bloquean', async () => {
    const backend = simularBackendRF03();
    render(<App />);
    await fallar(4);
    await intentar('regente01', CUENTAS.regente01.clave);
    await screen.findByRole('heading', { level: 1, name: /Hola/ });
    await usuario.click(screen.getByRole('button', { name: /Cerrar sesión/ }));
    await fallar(4);
    expect(aviso().textContent).toContain(MENSAJE_RECHAZO);
    expect(reloj()).toBeNull();
    // El quinto fallo consecutivo después del éxito sí bloquea.
    await fallar(1);
    expect(reloj().textContent).toBe('5:00');
    expect(backend.intentos).toHaveLength(10);
  });

  test('los fallos de validación en el navegador no llegan al servidor ni cuentan como intentos', async () => {
    const backend = simularBackendRF03();
    render(<App />);
    await fallar(4);
    const campoClave = screen.getByLabelText('Contraseña');
    await usuario.clear(campoClave);
    await usuario.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
    expect(screen.getByText('Ingresa tu contraseña.')).toBeTruthy();
    expect(backend.intentos).toHaveLength(4);
    expect(reloj()).toBeNull();
  });

  test('un envío duplicado cuenta como un solo intento', async () => {
    const backend = simularBackendRF03();
    const { container } = render(<App />);
    await fallar(3);
    await usuario.clear(screen.getByLabelText('Contraseña'));
    await usuario.type(screen.getByLabelText('Contraseña'), 'incorrecta-duplicada');
    const formulario = container.querySelector('form');
    act(() => { fireEvent.submit(formulario); fireEvent.submit(formulario); });
    await esperarRespuesta();
    expect(backend.intentos).toHaveLength(4);
    expect(reloj()).toBeNull();
  });
});
