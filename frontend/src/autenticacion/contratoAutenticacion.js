// SCRUM-70: Archivo nuevo. Reúne en un solo lugar lo que el frontend necesita saber
// del contrato HTTP del login: la ruta, los códigos de la respuesta y cómo se
// interpreta cada respuesta.
//
// PROPUESTA PENDIENTE DE VALIDAR CON JUNIOR (CON-03, docs/api/openapi.yaml).
// Se basa en el diseño 02 (sección 3) y en las decisiones D5 y D6 de Panorama:
//   POST /api/autenticacion/login   cuerpo: { nombreUsuario, credencial }
//   respuesta: { autenticado, codigo, mensaje, usuario }
// Si el contrato final cambia la ruta o los nombres de los códigos, solo hay que
// ajustar RUTA_LOGIN y CODIGOS; el formulario no cambia.

export const RUTA_LOGIN = '/autenticacion/login';

// SCRUM-70: Códigos que distinguen los resultados. El código HTTP solo no alcanza:
// el quinto fallo y un bloqueo ya vigente responden los dos 423, pero el diseño
// pide mensajes distintos ("Acceso bloqueado por 5 minutos" y "Bloqueo temporal
// vigente"). Panorama propone BLOQUEO_VIGENTE; los demás nombres son propuesta.
export const CODIGOS = {
  AUTENTICACION_EXITOSA: 'exito',
  CREDENCIALES_INCORRECTAS: 'credenciales',
  ACCESO_BLOQUEADO: 'bloqueo-activado',
  BLOQUEO_VIGENTE: 'bloqueo-vigente',
  DATOS_INVALIDOS: 'datos',
  ERROR_INTERNO: 'servidor'
};

// SCRUM-70: Mensajes del contrato (diseño 02, sección 3). Se usan solo si el backend
// no envía su propio "mensaje"; cuando lo envía, siempre se muestra el del backend.
export const MENSAJES_CONTRATO = {
  exito: 'Autenticación exitosa',
  credenciales: 'Credenciales incorrectas',
  'bloqueo-activado': 'Acceso bloqueado por 5 minutos',
  'bloqueo-vigente': 'Bloqueo temporal vigente',
  datos: 'Los datos enviados no son válidos.',
  servidor: 'No se pudo completar la operación. Intenta nuevamente.',
  conexion: 'No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.'
};

// SCRUM-70: Si la respuesta no trae "codigo" (por ejemplo, un error del proxy o una
// versión del backend que todavía no lo envía), se clasifica por el código HTTP.
// Un 423 sin código se trata como bloqueo vigente: en ambos casos el usuario debe
// esperar, y es la interpretación más prudente.
function tipoPorEstado(status) {
  if (status >= 200 && status < 300) return 'exito';
  if (status === 401) return 'credenciales';
  if (status === 423) return 'bloqueo-vigente';
  if (status === 400) return 'datos';
  if (status === 0) return 'conexion';
  return 'servidor';
}

// SCRUM-70: Convierte cualquier respuesta (o falta de respuesta) en un
// ResultadoAutenticacion del frontend:
//   { tipo, codigo, mensaje, usuario, datos }
// "tipo" es uno de: exito, credenciales, bloqueo-activado, bloqueo-vigente,
// datos, servidor o conexion. "datos" conserva el cuerpo completo de la respuesta.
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
