// Pruebas unitarias de EstadoAutenticacion (TEST-01).
// Son reglas puras: no usan servidor ni base de datos, y la hora sale de un reloj fijo
// para que el resultado no dependa del momento en que se corren.
// Siguen la estructura Arrange, Act, Assert.

const EstadoAutenticacion = require('../../src/autenticacion/estadoAutenticacion');
const { crearRelojFijo } = require('../../src/autenticacion/reloj');

const MILISEGUNDOS_POR_MINUTO = 60 * 1000;
const reloj = crearRelojFijo('2026-12-10T15:00:00Z');
const AHORA = reloj.ahora();
const FIN_BLOQUEO = new Date('2026-12-10T15:05:00Z');

function minutosDespues(fecha, minutos) {
  return new Date(fecha.getTime() + minutos * MILISEGUNDOS_POR_MINUTO);
}

describe('EstadoAutenticacion.registrarFallo', () => {
  test('suma un fallo y no bloquea mientras haya menos de 5 (RN-01)', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 0 });

    // Act
    const activoBloqueo = estado.registrarFallo(AHORA);

    // Assert
    expect(activoBloqueo).toBe(false);
    expect(estado.intentosFallidos).toBe(1);
    expect(estado.bloqueadoHasta).toBeNull();
  });

  test('el quinto fallo activa el bloqueo por 5 minutos (RN-01 y RN-03)', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 4 });

    // Act
    const activoBloqueo = estado.registrarFallo(AHORA);

    // Assert
    expect(activoBloqueo).toBe(true);
    expect(estado.intentosFallidos).toBe(5);
    expect(estado.bloqueadoHasta.getTime()).toBe(FIN_BLOQUEO.getTime());
    expect(estado.estaBloqueado(AHORA)).toBe(true);
  });

  test('durante un bloqueo vigente no cambia nada (RN-06)', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 5, bloqueadoHasta: FIN_BLOQUEO });
    const dosMinutosDespues = minutosDespues(AHORA, 2);

    // Act
    const activoBloqueo = estado.registrarFallo(dosMinutosDespues);

    // Assert
    expect(activoBloqueo).toBe(false);
    expect(estado.intentosFallidos).toBe(5);
    expect(estado.bloqueadoHasta.getTime()).toBe(FIN_BLOQUEO.getTime());
  });

  test('después de que termina el bloqueo, el siguiente fallo empieza un ciclo nuevo con 1 (RN-07)', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 5, bloqueadoHasta: FIN_BLOQUEO });
    const despuesDelBloqueo = minutosDespues(FIN_BLOQUEO, 1);

    // Act
    const activoBloqueo = estado.registrarFallo(despuesDelBloqueo);

    // Assert
    expect(activoBloqueo).toBe(false);
    expect(estado.intentosFallidos).toBe(1);
    expect(estado.bloqueadoHasta).toBeNull();
  });
});

describe('EstadoAutenticacion.estaBloqueado', () => {
  test('sigue bloqueado un instante antes de cumplirse los 5 minutos (RN-04)', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 5, bloqueadoHasta: FIN_BLOQUEO });
    const unInstanteAntes = new Date(FIN_BLOQUEO.getTime() - 1);

    // Act
    const bloqueado = estado.estaBloqueado(unInstanteAntes);

    // Assert
    expect(bloqueado).toBe(true);
  });

  test('deja de estar bloqueado justo a la hora de fin (RN-05)', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 5, bloqueadoHasta: FIN_BLOQUEO });

    // Act
    const bloqueado = estado.estaBloqueado(FIN_BLOQUEO);

    // Assert
    expect(bloqueado).toBe(false);
  });

  test('sin fecha de bloqueo no está bloqueado', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 3 });

    // Act
    const bloqueado = estado.estaBloqueado(AHORA);

    // Assert
    expect(bloqueado).toBe(false);
  });
});

describe('EstadoAutenticacion.registrarExito', () => {
  test('reinicia el contador a 0 después de un inicio de sesión correcto (RN-02)', () => {
    // Arrange
    const estado = new EstadoAutenticacion({ intentosFallidos: 3 });

    // Act
    estado.registrarExito();

    // Assert
    expect(estado.intentosFallidos).toBe(0);
    expect(estado.bloqueadoHasta).toBeNull();
  });
});
