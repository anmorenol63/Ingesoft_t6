export const MAX_LONGITUD_USUARIO = 80;
export const MAX_BYTES_CREDENCIAL = 1024;

function contarBytes(texto) {
  return new TextEncoder().encode(texto).length;
}

export function validarCredenciales({ nombreUsuario, credencial }) {
  const errores = {};
  const usuario = nombreUsuario.trim();

  if (!usuario) errores.nombreUsuario = 'Ingresa tu nombre de usuario.';
  else if (usuario.length > MAX_LONGITUD_USUARIO) {
    errores.nombreUsuario = `El usuario no puede superar ${MAX_LONGITUD_USUARIO} caracteres.`;
  }

  if (!credencial) errores.credencial = 'Ingresa tu contraseña.';
  else if (contarBytes(credencial) > MAX_BYTES_CREDENCIAL) {
    errores.credencial = 'La contraseña es demasiado larga.';
  }

  return errores;
}
