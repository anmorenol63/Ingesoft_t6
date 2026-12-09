// Arma el servicio de autenticación con sus dependencias reales:
// los repositorios que usan PostgreSQL y el reloj del servidor.
// El controlador usa este servicio; las pruebas pueden crear el suyo con dependencias falsas.

const ServicioAutenticacion = require('./servicioAutenticacion');
const repositorioUsuario = require('./repositorioUsuario');
const repositorioEstado = require('./repositorioEstadoAutenticacion');
const { relojSistema } = require('./reloj');

const servicioAutenticacion = new ServicioAutenticacion({
  repositorioUsuario,
  repositorioEstado,
  reloj: relojSistema,
});

module.exports = { servicioAutenticacion };
