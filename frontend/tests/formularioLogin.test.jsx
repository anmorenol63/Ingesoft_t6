import React from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormularioLogin } from '../src/autenticacion/formularioLogin.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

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
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('Bloqueo temporal vigente');
  expect(aviso.className).toContain('notice-bloqueo');
  expect(screen.getByRole('timer').textContent).toBe('5:00');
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
  expect(screen.getByRole('timer').textContent).toBe('5:00');
});

test('muestra el mensaje del servidor cuando hay un error interno (503)', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({
    mensaje: 'No se pudo completar la operación. Intenta nuevamente.'
  }) }));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('Error técnico');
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

function responderBloqueo() {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 423, json: async () => ({
    autenticado: false, mensaje: 'Acceso bloqueado temporalmente por cinco minutos.', usuario: null,
    bloqueadoHasta: '2026-11-12T12:05:00Z', horaServidor: '2026-11-12T12:00:00Z'
  }) }));
}

async function bloquearConRelojFalso() {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  responderBloqueo();
  const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await usuario.type(screen.getByLabelText('Usuario'), 'auxiliar01');
  await usuario.type(screen.getByLabelText('Contraseña'), 'clave');
  await usuario.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  await screen.findByRole('timer');
  return usuario;
}

test('el contador usa la duración del servidor aunque el reloj del navegador sea distinto', async () => {
  // El navegador marca 2030, pero el servidor informa un bloqueo de 5 minutos en 2026.
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date('2030-01-01T08:00:00Z') });
  responderBloqueo();
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  expect((await screen.findByRole('timer')).textContent).toBe('5:00');
  expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('5 minutos');
});

test('el contador disminuye cada segundo y muestra la hora aproximada de fin', async () => {
  await bloquearConRelojFalso();
  expect(screen.getByRole('status').textContent).toMatch(/^Podrás volver a intentarlo hacia las /);
  expect(screen.getByRole('status').textContent).not.toContain('..');
  await act(async () => { vi.advanceTimersByTime(61_000); });
  expect(screen.getByRole('timer').textContent).toBe('3:59');
  expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('3 minutos y 59 segundos');
});

test('al terminar los cinco minutos informa que se puede volver a intentar', async () => {
  await bloquearConRelojFalso();
  await act(async () => { vi.advanceTimersByTime(5 * 60_000); });
  expect(screen.queryByRole('timer')).toBeNull();
  expect(screen.getByRole('status').textContent).toBe('El tiempo de bloqueo terminó. Puedes volver a intentarlo.');
  // El botón sigue disponible: el backend decide si el nuevo intento se evalúa.
  expect(screen.getByRole('button', { name: /Iniciar sesión/ }).disabled).toBe(false);
});

test('el contador se oculta con otra cuenta y reaparece al volver a la cuenta bloqueada', async () => {
  const usuario = await bloquearConRelojFalso();
  const campo = screen.getByLabelText('Usuario');
  await usuario.type(campo, 'x');
  expect(screen.queryByRole('timer')).toBeNull();
  await usuario.type(campo, '{Backspace}');
  expect(screen.getByRole('timer')).toBeTruthy();
});

test('el texto que se anuncia no cambia mientras corre el reloj', async () => {
  await bloquearConRelojFalso();
  const anuncio = screen.getByRole('status').textContent;
  await act(async () => { vi.advanceTimersByTime(30_000); });
  expect(screen.getByRole('status').textContent).toBe(anuncio);
});

test('sin fechas válidas del servidor muestra el aviso de bloqueo sin contador', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 423, json: async () => ({
    mensaje: 'Acceso bloqueado temporalmente.', bloqueadoHasta: 'fecha-invalida', horaServidor: '2026-11-12T12:00:00Z'
  }) }));
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await enviarCredenciales();
  expect((await screen.findByRole('alert')).textContent).toContain('Acceso bloqueado temporalmente.');
  expect(screen.queryByRole('timer')).toBeNull();
});

function respuestaPendiente() {
  let responder;
  const promesa = new Promise(resolve => { responder = resolve; });
  return { promesa, responder: (status, cuerpo) => responder({ ok: status < 400, status, json: async () => cuerpo }) };
}

async function llenarFormulario() {
  await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
}

test('un doble clic envía una sola solicitud', async () => {
  const pendiente = respuestaPendiente();
  const fetchMock = vi.fn().mockReturnValue(pendiente.promesa);
  vi.stubGlobal('fetch', fetchMock);
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await llenarFormulario();
  await userEvent.dblClick(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await act(async () => pendiente.responder(401, { mensaje: 'Usuario o contraseña incorrectos.' }));
});

test('dos envíos en el mismo instante, antes de que React actualice la pantalla, generan una sola solicitud', async () => {
  // Simula el caso que el botón desactivado no alcanza a cubrir: dos envíos
  // (por ejemplo, Enter y clic) procesados antes del siguiente render.
  const pendiente = respuestaPendiente();
  const fetchMock = vi.fn().mockReturnValue(pendiente.promesa);
  vi.stubGlobal('fetch', fetchMock);
  const { container } = render(<FormularioLogin alIngresar={vi.fn()} />);
  await llenarFormulario();
  const formulario = container.querySelector('form');
  act(() => { fireEvent.submit(formulario); fireEvent.submit(formulario); });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await act(async () => pendiente.responder(401, { mensaje: 'Usuario o contraseña incorrectos.' }));
});

test('presionar Enter varias veces mientras espera no repite la solicitud', async () => {
  const pendiente = respuestaPendiente();
  const fetchMock = vi.fn().mockReturnValue(pendiente.promesa);
  vi.stubGlobal('fetch', fetchMock);
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await llenarFormulario();
  await userEvent.type(screen.getByLabelText('Contraseña'), '{Enter}{Enter}{Enter}');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await act(async () => pendiente.responder(401, { mensaje: 'Usuario o contraseña incorrectos.' }));
});

test('mientras espera, el formulario queda ocupado y luego se libera', async () => {
  const pendiente = respuestaPendiente();
  const fetchMock = vi.fn().mockReturnValueOnce(pendiente.promesa)
    .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ mensaje: 'Usuario o contraseña incorrectos.' }) });
  vi.stubGlobal('fetch', fetchMock);
  const { container } = render(<FormularioLogin alIngresar={vi.fn()} />);
  await llenarFormulario();
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));

  const boton = screen.getByRole('button', { name: /Comprobando/ });
  expect(boton.disabled).toBe(true);
  expect(container.querySelector('form').getAttribute('aria-busy')).toBe('true');
  expect(screen.getByLabelText('Usuario').readOnly).toBe(true);
  expect(screen.getByLabelText('Contraseña').readOnly).toBe(true);

  await act(async () => pendiente.responder(401, { mensaje: 'Usuario o contraseña incorrectos.' }));
  expect(screen.getByRole('button', { name: /Iniciar sesión/ }).disabled).toBe(false);
  expect(container.querySelector('form').getAttribute('aria-busy')).toBe('false');
  expect(screen.getByLabelText('Usuario').readOnly).toBe(false);

  // Una vez liberado, se puede volver a enviar.
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('si el servidor no responde a tiempo, cancela la solicitud y libera el formulario', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  // fetch que nunca responde, salvo que se cancele con la señal del AbortController.
  vi.stubGlobal('fetch', vi.fn((ruta, opciones) => new Promise((resolve, reject) => {
    opciones.signal.addEventListener('abort', () => reject(new DOMException('Cancelada', 'AbortError')));
  })));
  const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<FormularioLogin alIngresar={vi.fn()} />);
  await usuario.type(screen.getByLabelText('Usuario'), 'regente01');
  await usuario.type(screen.getByLabelText('Contraseña'), 'clave');
  await usuario.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(screen.getByRole('button', { name: /Comprobando/ }).disabled).toBe(true);

  await act(async () => { vi.advanceTimersByTime(15_000); });
  const aviso = await screen.findByRole('alert');
  expect(aviso.textContent).toContain('Error técnico');
  expect(aviso.textContent).toContain('El servidor tardó demasiado en responder.');
  expect(screen.getByRole('button', { name: /Iniciar sesión/ }).disabled).toBe(false);
});

test('después de un error de conexión se puede volver a intentar', async () => {
  const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce({ ok: true, json: async () => ({ autenticado: true }) });
  vi.stubGlobal('fetch', fetchMock);
  const alIngresar = vi.fn();
  render(<FormularioLogin alIngresar={alIngresar} />);
  await llenarFormulario();
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect((await screen.findByRole('alert')).textContent).toContain('Sin conexión con el servidor');
  await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(alIngresar).toHaveBeenCalledOnce();
});

describe('FE-02 · Formulario de inicio de sesión', () => {
  test('se pueden ingresar ambos datos y se envían solo nombreUsuario y credencial', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const alEnviar = vi.fn().mockResolvedValue({ tipo: 'exito' });
    render(<FormularioLogin alIngresar={vi.fn()} alEnviar={alEnviar} />);

    await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
    await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));

    expect(alEnviar).toHaveBeenCalledOnce();
    expect(alEnviar.mock.calls[0][0]).toEqual({ nombreUsuario: 'regente01', credencial: 'clave' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('no incluye campos para enviar el contador de intentos ni la fecha de bloqueo (REST-01)', () => {
    const { container } = render(<FormularioLogin alIngresar={vi.fn()} alEnviar={vi.fn()} />);

    const campos = [...container.querySelectorAll('input, select, textarea')];
    expect(campos.map(campo => campo.id)).toEqual(['usuario', 'credencial']);
    expect(container.innerHTML).not.toMatch(/intentos|bloqueadoHasta|bloqueado_hasta/i);
  });

  test('con campos inválidos no llama a la función de envío', async () => {
    const alEnviar = vi.fn();
    render(<FormularioLogin alIngresar={vi.fn()} alEnviar={alEnviar} />);

    await userEvent.type(screen.getByLabelText('Usuario'), '   ');
    await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));

    expect(alEnviar).not.toHaveBeenCalled();
    expect(screen.getByText('Ingresa tu nombre de usuario.')).toBeTruthy();
    expect(screen.getByText('Ingresa tu contraseña.')).toBeTruthy();
  });

  test('mientras espera la respuesta no llama de nuevo a la función de envío', async () => {
    let responder;
    const alEnviar = vi.fn(() => new Promise(resolve => { responder = resolve; }));
    const { container } = render(<FormularioLogin alIngresar={vi.fn()} alEnviar={alEnviar} />);
    await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');

    const formulario = container.querySelector('form');
    act(() => { fireEvent.submit(formulario); fireEvent.submit(formulario); });
    await userEvent.type(screen.getByLabelText('Contraseña'), '{Enter}');

    expect(alEnviar).toHaveBeenCalledOnce();
    await act(async () => responder({ tipo: 'exito' }));
  });
});

// SCRUM-79: Renumerado de FE-03 a FE-04 según el plan actualizado.
describe('FE-04 · El formulario procesa el resultado de la API', () => {
  async function enviar(alEnviar, alIngresar = vi.fn()) {
    render(<FormularioLogin alIngresar={alIngresar} alEnviar={alEnviar} />);
    await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
    await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));
  }

  test('con un resultado "exito" llama a alIngresar y no muestra avisos', async () => {
    const alIngresar = vi.fn();
    await enviar(vi.fn().mockResolvedValue({ tipo: 'exito', mensaje: 'Autenticación exitosa' }), alIngresar);
    expect(alIngresar).toHaveBeenCalledOnce();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('con un rechazo muestra el mensaje recibido y no llama a alIngresar', async () => {
    const alIngresar = vi.fn();
    await enviar(vi.fn().mockResolvedValue({ tipo: 'credenciales', mensaje: 'Credenciales incorrectas', datos: {} }), alIngresar);
    expect((await screen.findByRole('alert')).textContent).toContain('Credenciales incorrectas');
    expect(alIngresar).not.toHaveBeenCalled();
  });

  test('los dos tipos de bloqueo usan el estilo de aviso de bloqueo', async () => {
    await enviar(vi.fn().mockResolvedValue({ tipo: 'bloqueo-vigente', mensaje: 'Bloqueo temporal vigente', datos: {} }));
    const aviso = await screen.findByRole('alert');
    expect(aviso.className).toContain('notice-bloqueo');
    expect(aviso.textContent).toContain('Bloqueo temporal vigente');
  });

  test('si falla algo inesperado en el frontend, informa el error y libera el formulario', async () => {
    await enviar(vi.fn().mockRejectedValue(new Error('fallo interno')));
    expect((await screen.findByRole('alert')).textContent).toContain('Ocurrió un error inesperado.');
    expect(screen.getByRole('button', { name: /Iniciar sesión/ }).disabled).toBe(false);
  });
});

// SCRUM-79: Renumerado de FE-04 a FE-05 según el plan actualizado.
describe('FE-05 · Títulos de cada resultado', () => {
  test.each([
    ['credenciales', 'Credenciales incorrectas', 'No se pudo iniciar sesión', 'notice-credenciales'],
    ['bloqueo-activado', 'Acceso bloqueado por 5 minutos', 'Cuenta bloqueada temporalmente', 'notice-bloqueo'],
    ['bloqueo-vigente', 'Bloqueo temporal vigente', 'Tu cuenta sigue bloqueada', 'notice-bloqueo'],
    ['datos', 'Los datos enviados no son válidos.', 'Revisa los datos ingresados', 'notice-datos'],
    ['servidor', 'No se pudo completar la operación. Intenta nuevamente.', 'Error técnico', 'notice-servidor'],
    ['conexion', 'No se pudo conectar con el servidor.', 'Sin conexión con el servidor', 'notice-conexion']
  ])('el resultado "%s" muestra el mensaje del backend con su título', async (tipo, mensaje, titulo, clase) => {
    render(<FormularioLogin alEnviar={vi.fn().mockResolvedValue({ tipo, mensaje, datos: {} })} />);
    await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
    await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));

    const aviso = await screen.findByRole('alert');
    expect(aviso.querySelector('.notice-title').textContent).toBe(titulo);
    expect(aviso.textContent).toContain(mensaje);
    expect(aviso.className).toContain(clase);
  });

  test('un éxito reemplaza el formulario por el aviso y llama a alIngresar con el resultado', async () => {
    const alIngresar = vi.fn();
    const resultado = { tipo: 'exito', mensaje: 'Autenticación exitosa', usuario: { nombre: 'Laura' } };
    render(<FormularioLogin alIngresar={alIngresar} alEnviar={vi.fn().mockResolvedValue(resultado)} />);
    await userEvent.type(screen.getByLabelText('Usuario'), 'regente01');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
    await userEvent.click(screen.getByRole('button', { name: /Iniciar sesión/ }));

    expect((await screen.findByRole('status')).textContent).toContain('Bienvenido, Laura.');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(alIngresar).toHaveBeenCalledWith(resultado);
  });
});
