// Aviso que aparece debajo del botón con la respuesta del inicio de sesión.
// El estilo se elige por el codigo, nunca por el texto del mensaje
// (docs/design/03_Guía_visual_del_login.md, sección 5).

import { CODIGO_SIN_CONEXION } from './apiAutenticacion.js';

// Estilo e ícono de cada codigo del contrato; lo que no esté aquí se muestra como aviso técnico.
const ESTILOS_POR_CODIGO = {
  AUTENTICACION_EXITOSA: { clase: 'aviso--exito', icono: '✓' },
  CREDENCIALES_INCORRECTAS: { clase: 'aviso--error', icono: null },
  SOLICITUD_INVALIDA: { clase: 'aviso--error', icono: null },
  BLOQUEO_ACTIVADO: { clase: 'aviso--bloqueo', icono: '🔒' },
  BLOQUEO_VIGENTE: { clase: 'aviso--bloqueo', icono: '🔒' },
  ERROR_INTERNO: { clase: 'aviso--tecnico', icono: null },
  [CODIGO_SIN_CONEXION]: { clase: 'aviso--tecnico', icono: null },
};

const ESTILO_TECNICO = { clase: 'aviso--tecnico', icono: null };

/**
 * @param {object} props
 * @param {{ codigo: string, mensaje: string, usuario?: { nombre: string } }} props.resultado
 */
function AvisoAutenticacion({ resultado }) {
  const estilo = ESTILOS_POR_CODIGO[resultado.codigo] || ESTILO_TECNICO;
  const exitoso = resultado.codigo === 'AUTENTICACION_EXITOSA';

  return (
    <div className={'aviso ' + estilo.clase} role="status">
      {estilo.icono && (
        <span className="aviso__icono" aria-hidden="true">{estilo.icono}</span>
      )}
      <div>
        <p className="aviso__mensaje">{resultado.mensaje}</p>
        {exitoso && resultado.usuario && (
          <p className="aviso__bienvenida">Bienvenido, {resultado.usuario.nombre}</p>
        )}
      </div>
    </div>
  );
}

export default AvisoAutenticacion;
