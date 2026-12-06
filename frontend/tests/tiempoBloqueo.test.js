// SCRUM-52: Archivo nuevo. Prueba las funciones del tiempo de bloqueo por separado.
import { afterEach, expect, test, vi } from 'vitest';
import { calcularFinBloqueo, describirTiempo, formatearTiempo } from '../src/autenticacion/tiempoBloqueo.js';

afterEach(() => { vi.useRealTimers(); });

test('calcula el fin con la duración del servidor y la hora local', () => {
  vi.useFakeTimers({ now: 1_000_000 });
  expect(calcularFinBloqueo({ horaServidor: '2026-11-12T12:00:00Z', bloqueadoHasta: '2026-11-12T12:05:00Z' }))
    .toBe(1_000_000 + 5 * 60_000);
});

test('devuelve null si faltan datos, las fechas no son válidas o la duración no es positiva', () => {
  expect(calcularFinBloqueo(undefined)).toBeNull();
  expect(calcularFinBloqueo({ bloqueadoHasta: '2026-11-12T12:05:00Z' })).toBeNull();
  expect(calcularFinBloqueo({ horaServidor: 'x', bloqueadoHasta: '2026-11-12T12:05:00Z' })).toBeNull();
  expect(calcularFinBloqueo({ horaServidor: '2026-11-12T12:05:00Z', bloqueadoHasta: '2026-11-12T12:05:00Z' })).toBeNull();
});

test('formatea el reloj como m:ss', () => {
  expect(formatearTiempo(300)).toBe('5:00');
  expect(formatearTiempo(299)).toBe('4:59');
  expect(formatearTiempo(9)).toBe('0:09');
  expect(formatearTiempo(-3)).toBe('0:00');
});

test('describe el tiempo en palabras para lectores de pantalla', () => {
  expect(describirTiempo(300)).toBe('5 minutos');
  expect(describirTiempo(61)).toBe('1 minuto y 1 segundo');
  expect(describirTiempo(45)).toBe('45 segundos');
  expect(describirTiempo(0)).toBe('0 segundos');
});
