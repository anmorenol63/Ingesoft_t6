// SCRUM-50: Archivo nuevo. Contiene las reglas de validación del formulario de
// inicio de sesión como funciones puras (sin React), para poder probarlas solas
// y reutilizarlas. Las reglas son las mismas que aplica el backend en
// controladorAutenticacion.js, así el usuario recibe el aviso antes de enviar.
// El backend sigue validando por su cuenta: esta validación solo mejora la
// experiencia y no reemplaza la del servidor (REST-01 del RF-03).

// SCRUM-50: Los límites pasan de formularioLogin.jsx a este archivo porque ahora
// los usan tanto los inputs como las reglas de validación.
export const MAX_LONGITUD_USUARIO = 80;
export const MAX_BYTES_CREDENCIAL = 1024;

// SCRUM-50: El backend mide la contraseña en bytes (Buffer.byteLength), no en
// caracteres. Una letra con tilde o un emoji ocupan más de un byte, así que se
// mide igual aquí con TextEncoder para que ambos lados coincidan.
function contarBytes(texto) {
  return new TextEncoder().encode(texto).length;
}

// SCRUM-50: Devuelve un objeto con un mensaje por cada campo inválido.
// Si el objeto está vacío, el formulario se puede enviar.
export function validarCredenciales({ nombreUsuario, credencial }) {
  const errores = {};
  const usuario = nombreUsuario.trim();

  // SCRUM-50: Un usuario escrito solo con espacios pasaba el "required" de HTML
  // y el backend lo rechazaba con un 400. Ahora se detecta antes de enviar.
  if (!usuario) errores.nombreUsuario = 'Ingresa tu nombre de usuario.';
  else if (usuario.length > MAX_LONGITUD_USUARIO) {
    errores.nombreUsuario = `El usuario no puede superar ${MAX_LONGITUD_USUARIO} caracteres.`;
  }

  // SCRUM-50: La contraseña no se recorta: los espacios pueden ser parte de ella.
  if (!credencial) errores.credencial = 'Ingresa tu contraseña.';
  else if (contarBytes(credencial) > MAX_BYTES_CREDENCIAL) {
    errores.credencial = 'La contraseña es demasiado larga.';
  }

  return errores;
}
