// Esquema de la solicitud de inicio de sesión (capa Presentation, Schema).
// Revisa que el cuerpo tenga exactamente nombreUsuario y credencial como texto no vacío.
// Contrato: SolicitudAutenticacion en docs/api/openapi.yaml.

const CAMPOS_PERMITIDOS = ['nombreUsuario', 'credencial'];

function esTextoConContenido(valor) {
  return typeof valor === 'string' && valor.trim() !== '';
}

/**
 * @param {unknown} cuerpo req.body tal como llega.
 * @returns {{ valida: boolean, nombreUsuario?: string, credencial?: string }}
 */
function validarSolicitudAutenticacion(cuerpo) {
  if (cuerpo === null || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    return { valida: false };
  }

  // El frontend solo envía estos dos campos (REST-01): nada de contadores ni fechas.
  const tieneCamposExtra = Object.keys(cuerpo).some((campo) => !CAMPOS_PERMITIDOS.includes(campo));
  if (tieneCamposExtra) {
    return { valida: false };
  }

  const { nombreUsuario, credencial } = cuerpo;
  if (!esTextoConContenido(nombreUsuario) || !esTextoConContenido(credencial)) {
    return { valida: false };
  }

  return { valida: true, nombreUsuario, credencial };
}

module.exports = { validarSolicitudAutenticacion };
