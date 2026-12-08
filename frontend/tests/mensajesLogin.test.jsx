// SCRUM-71: Prueba trasladada desde tests/inicio.test.jsx, que se elimina junto con
// la página de inicio. Los mensajes del panel izquierdo del login no cambiaron.
import React, { act } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MensajesLogin } from '../src/autenticacion/mensajesLogin.jsx';

afterEach(() => { cleanup(); vi.useRealTimers(); });

test('mensajes del login cambian automáticamente con capas para transición', () => {
  vi.useFakeTimers();
  const { container } = render(<MensajesLogin />);
  expect(container.querySelector('.is-visible h1').textContent).toBe('El cuidado empiezacon el control.');
  act(() => vi.advanceTimersByTime(7000));
  expect(container.querySelector('.is-visible h1').textContent).toBe('Cada medicamento cuenta.');
  expect(container.querySelectorAll('.is-visible').length).toBe(1);
});
