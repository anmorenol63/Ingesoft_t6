// Reloj que usa el servicio para saber la hora actual.
// En el sistema es la hora del servidor; en las pruebas se usa una hora fija
// para que los resultados no dependan del momento en que se ejecutan.

const relojSistema = {
  ahora: () => new Date(),
};

// Reloj que siempre devuelve la misma fecha (para pruebas).
function crearRelojFijo(fecha) {
  const fechaFija = new Date(fecha);
  return {
    ahora: () => new Date(fechaFija),
  };
}

module.exports = { relojSistema, crearRelojFijo };
