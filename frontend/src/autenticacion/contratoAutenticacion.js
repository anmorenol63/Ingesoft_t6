// Contrato HTTP del login tal como lo usa el frontend.
// Pendiente de validar con el contrato oficial (CON-03, docs/api/openapi.yaml).
// Si cambian la ruta o los nombres de los códigos, solo se ajustan RUTA_LOGIN y CODIGOS.
export const RUTA_LOGIN = '/autenticacion/login';

export const CODIGOS = {
  AUTENTICACION_EXITOSA: 'exito',
  CREDENCIALES_INCORRECTAS: 'credenciales',
  ACCESO_BLOQUEADO: 'bloqueo-activado',
  BLOQUEO_VIGENTE: 'bloqueo-vigente',
  DATOS_INVALIDOS: 'datos',
  ERROR_INTERNO: 'servidor'
};

export const MENSAJES_CONTRATO = {
  exito: 'Autenticación exitosa',
  credenciales: 'Credenciales incorrectas',
  'bloqueo-activado': 'Acceso bloqueado por 5 minutos',
  'bloqueo-vigente': 'Bloqueo temporal vigente',
  datos: 'Los datos enviados no son válidos.',
  servidor: 'No se pudo completar la operación. Intenta nuevamente.',
  conexion: 'No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.'
};

function tipoPorEstado(status) {
  if (status >= 200 && status < 300) return 'exito';
  if (status === 401) return 'credenciales';
  if (status === 423) return 'bloqueo-vigente';
  if (status === 400) return 'datos';
  if (status === 0) return 'conexion';
  return 'servidor';
}

export function interpretarRespuesta({ status, cuerpo = {} }) {
  const codigo = typeof cuerpo.codigo === 'string' ? cuerpo.codigo : null;
  let tipo = (codigo && CODIGOS[codigo]) || tipoPorEstado(status);
  // Un 2xx que dice explícitamente que no hubo autenticación no es un éxito.
  if (tipo === 'exito' && cuerpo.autenticado === false) tipo = 'servidor';
  return {
    tipo,
    codigo,
    mensaje: cuerpo.mensaje || MENSAJES_CONTRATO[tipo],
    usuario: tipo === 'exito' ? cuerpo.usuario ?? null : null,
    datos: cuerpo
  };
}
