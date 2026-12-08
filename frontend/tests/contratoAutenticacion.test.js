// SCRUM-70: Archivo nuevo. Prueba cómo se interpreta cada respuesta del contrato.
import { describe, expect, test } from 'vitest';
import { CODIGOS, interpretarRespuesta, RUTA_LOGIN } from '../src/autenticacion/contratoAutenticacion.js';

describe('interpretarRespuesta', () => {
  test('la ruta del login es la del contrato propuesto', () => {
    expect(RUTA_LOGIN).toBe('/autenticacion/login');
  });

  test('cada código del contrato tiene un tipo de resultado', () => {
    expect(Object.keys(CODIGOS)).toEqual(['AUTENTICACION_EXITOSA', 'CREDENCIALES_INCORRECTAS', 'ACCESO_BLOQUEADO', 'BLOQUEO_VIGENTE', 'DATOS_INVALIDOS', 'ERROR_INTERNO']);
  });

  test('el campo "codigo" distingue el quinto fallo de un bloqueo vigente, aunque ambos sean 423', () => {
    expect(interpretarRespuesta({ status: 423, cuerpo: { codigo: 'ACCESO_BLOQUEADO' } }).tipo).toBe('bloqueo-activado');
    expect(interpretarRespuesta({ status: 423, cuerpo: { codigo: 'BLOQUEO_VIGENTE' } }).tipo).toBe('bloqueo-vigente');
  });

  test('si falta "codigo", clasifica por el código HTTP', () => {
    expect(interpretarRespuesta({ status: 200, cuerpo: {} }).tipo).toBe('exito');
    expect(interpretarRespuesta({ status: 401, cuerpo: {} }).tipo).toBe('credenciales');
    expect(interpretarRespuesta({ status: 423, cuerpo: {} }).tipo).toBe('bloqueo-vigente');
    expect(interpretarRespuesta({ status: 400, cuerpo: {} }).tipo).toBe('datos');
    expect(interpretarRespuesta({ status: 0, cuerpo: {} }).tipo).toBe('conexion');
    expect(interpretarRespuesta({ status: 503, cuerpo: {} }).tipo).toBe('servidor');
  });

  test('un código desconocido no rompe nada: se usa el código HTTP', () => {
    expect(interpretarRespuesta({ status: 401, cuerpo: { codigo: 'OTRO' } })).toMatchObject({ tipo: 'credenciales', codigo: 'OTRO' });
  });

  test('prefiere el mensaje del backend y, si no hay, usa el del contrato', () => {
    expect(interpretarRespuesta({ status: 401, cuerpo: { mensaje: 'Texto del backend' } }).mensaje).toBe('Texto del backend');
    expect(interpretarRespuesta({ status: 423, cuerpo: { codigo: 'ACCESO_BLOQUEADO' } }).mensaje).toBe('Acceso bloqueado por 5 minutos');
    expect(interpretarRespuesta({ status: 423, cuerpo: { codigo: 'BLOQUEO_VIGENTE' } }).mensaje).toBe('Bloqueo temporal vigente');
  });

  test('solo un éxito incluye el usuario, y un 2xx con autenticado=false no es un éxito', () => {
    expect(interpretarRespuesta({ status: 200, cuerpo: { usuario: { nombre: 'R' } } }).usuario).toEqual({ nombre: 'R' });
    expect(interpretarRespuesta({ status: 401, cuerpo: { usuario: { nombre: 'R' } } }).usuario).toBeNull();
    expect(interpretarRespuesta({ status: 200, cuerpo: { autenticado: false } }).tipo).toBe('servidor');
  });

  test('conserva el cuerpo completo en "datos"', () => {
    const cuerpo = { codigo: 'ACCESO_BLOQUEADO', bloqueadoHasta: '2026-12-08T12:05:00Z' };
    expect(interpretarRespuesta({ status: 423, cuerpo }).datos).toBe(cuerpo);
  });
});
