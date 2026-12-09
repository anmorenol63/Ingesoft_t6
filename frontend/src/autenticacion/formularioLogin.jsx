// Formulario de inicio de sesión (RF-03).
// Solo pide el nombre de usuario y la contraseña (REST-01): el contador de intentos
// y la fecha de bloqueo los controla el backend.

import { useState } from 'react';

/**
 * @param {object} props
 * @param {(datos: { nombreUsuario: string, credencial: string }) => void} props.alEnviar
 * @param {boolean} props.enviando Mientras es true el botón queda deshabilitado.
 */
function FormularioLogin({ alEnviar, enviando }) {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [credencial, setCredencial] = useState('');
  const [errores, setErrores] = useState({});

  function validar() {
    const nuevosErrores = {};
    if (nombreUsuario.trim() === '') {
      nuevosErrores.nombreUsuario = 'Ingrese su nombre de usuario';
    }
    if (credencial.trim() === '') {
      nuevosErrores.credencial = 'Ingrese su contraseña';
    }
    return nuevosErrores;
  }

  function manejarEnvio(evento) {
    evento.preventDefault();
    const nuevosErrores = validar();
    setErrores(nuevosErrores);

    if (Object.keys(nuevosErrores).length === 0) {
      alEnviar({ nombreUsuario: nombreUsuario.trim(), credencial });
    }
  }

  return (
    <form className="formulario" onSubmit={manejarEnvio} noValidate>
      <div className="formulario__campo">
        <label className="formulario__etiqueta" htmlFor="nombreUsuario">Usuario</label>
        <input
          id="nombreUsuario"
          className="formulario__entrada"
          type="text"
          autoComplete="username"
          value={nombreUsuario}
          onChange={(evento) => setNombreUsuario(evento.target.value)}
          aria-invalid={errores.nombreUsuario ? 'true' : 'false'}
          aria-describedby={errores.nombreUsuario ? 'error-nombreUsuario' : undefined}
          disabled={enviando}
        />
        {errores.nombreUsuario && (
          <p id="error-nombreUsuario" className="formulario__error">{errores.nombreUsuario}</p>
        )}
      </div>

      <div className="formulario__campo">
        <label className="formulario__etiqueta" htmlFor="credencial">Contraseña</label>
        <input
          id="credencial"
          className="formulario__entrada"
          type="password"
          autoComplete="current-password"
          value={credencial}
          onChange={(evento) => setCredencial(evento.target.value)}
          aria-invalid={errores.credencial ? 'true' : 'false'}
          aria-describedby={errores.credencial ? 'error-credencial' : undefined}
          disabled={enviando}
        />
        {errores.credencial && (
          <p id="error-credencial" className="formulario__error">{errores.credencial}</p>
        )}
      </div>

      <button className="formulario__boton" type="submit" disabled={enviando}>
        <span>{enviando ? 'Verificando…' : 'Ingresar'}</span>
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}

export default FormularioLogin;
