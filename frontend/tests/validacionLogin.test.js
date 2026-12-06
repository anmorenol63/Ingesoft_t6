// SCRUM-50: Archivo nuevo. Prueba las reglas de validación por separado del componente.
import { expect, test } from 'vitest';
import { validarCredenciales } from '../src/autenticacion/validacionLogin.js';

test('acepta credenciales completas', () => {
  expect(validarCredenciales({ nombreUsuario: 'regente01', credencial: 'clave' })).toEqual({});
});

test('exige usuario y contraseña', () => {
  expect(validarCredenciales({ nombreUsuario: ' ', credencial: '' })).toEqual({
    nombreUsuario: 'Ingresa tu nombre de usuario.', credencial: 'Ingresa tu contraseña.'
  });
});

test('aplica los mismos límites que el backend', () => {
  expect(validarCredenciales({ nombreUsuario: 'a'.repeat(81), credencial: 'x' }).nombreUsuario)
    .toBe('El usuario no puede superar 80 caracteres.');
  expect(validarCredenciales({ nombreUsuario: 'a'.repeat(80), credencial: 'x' })).toEqual({});
  // "ñ" ocupa 2 bytes: 513 caracteres son 1026 bytes y superan el límite de 1024.
  expect(validarCredenciales({ nombreUsuario: 'a', credencial: 'ñ'.repeat(513) }).credencial)
    .toBe('La contraseña es demasiado larga.');
  expect(validarCredenciales({ nombreUsuario: 'a', credencial: 'ñ'.repeat(512) })).toEqual({});
});

test('no recorta la contraseña: los espacios cuentan', () => {
  expect(validarCredenciales({ nombreUsuario: 'a', credencial: '   ' })).toEqual({});
});
