import React, { useRef, useState } from 'react';
import { solicitar } from './apiAutenticacion.js';
import { calcularFinBloqueo, describirTiempo, formatearHora, formatearTiempo, useSegundosRestantes } from './tiempoBloqueo.js';
import { MAX_BYTES_CREDENCIAL, MAX_LONGITUD_USUARIO, validarCredenciales } from './validacionLogin.js';

const TIEMPO_LIMITE_LOGIN_MS = 15000;

function clasificarRechazo(status) {
  if (status === 423) return 'bloqueo';
  if (status === 401) return 'credenciales';
  if (status === 400) return 'datos';
  if (status === 0) return 'conexion';
  return 'servidor';
}

const TITULOS_RECHAZO = {
  bloqueo: 'Acceso bloqueado temporalmente',
  credenciales: 'No se pudo iniciar sesión',
  datos: 'Revisa los datos ingresados',
  conexion: 'Sin conexión con el servidor',
  servidor: 'Error del servidor',
  // SCRUM-55: Tipo nuevo para cuando el login fue correcto pero la sesión no se
  // pudo abrir (falló la carga de /api/inicio).
  sesion: 'No se pudo abrir la sesión'
};

// SCRUM-55: Mensajes para cuando el backend aceptó las credenciales pero la
// página de inicio no se pudo cargar. Con un 401 en /api/inicio, lo más probable
// es que el navegador no haya guardado la cookie de sesión (por ejemplo, si el
// backend usa COOKIE_SECURE=true y la aplicación se abre con http://).
function mensajeSesionNoAbierta(error) {
  if (error.status === 401) {
    return 'Tus credenciales son correctas, pero el navegador no conservó la sesión. Verifica que las cookies estén permitidas e intenta nuevamente.';
  }
  return `Tus credenciales son correctas, pero no se pudo cargar la página de inicio. ${error.message}`;
}

function AvisoServidor({ rechazo }) {
  return <div className={`notice notice-${rechazo.tipo}`} role="alert">
    <strong className="notice-title">{TITULOS_RECHAZO[rechazo.tipo]}</strong>
    <span>{rechazo.mensaje}</span>
  </div>;
}

function AvisoBloqueo({ bloqueo, segundosRestantes }) {
  if (segundosRestantes === 0) {
    return <div className="lock-timer is-finished">
      <p role="status">El tiempo de bloqueo terminó. Puedes volver a intentarlo.</p>
    </div>;
  }

  const porcentaje = Math.min(100, (segundosRestantes / bloqueo.duracionSegundos) * 100);
  const hora = formatearHora(bloqueo.fin);
  const pista = `Podrás volver a intentarlo hacia las ${hora}${hora.endsWith('.') ? '' : '.'}`;
  return <div className="lock-timer">
    <div className="lock-timer-row">
      <span>Tiempo restante aproximado</span>
      <span role="timer" className="lock-timer-clock" aria-label={describirTiempo(segundosRestantes)}>
        {formatearTiempo(segundosRestantes)}
      </span>
    </div>
    <div className="lock-timer-bar" aria-hidden="true"><span style={{ width: `${porcentaje}%` }} /></div>
    <p role="status" className="lock-timer-hint">{pista}</p>
  </div>;
}

function ErrorCampo({ id, mensaje }) {
  if (!mensaje) return null;
  return <p id={id} className="field-error">{mensaje}</p>;
}

export function FormularioLogin({ alIngresar }) {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [credencial, setCredencial] = useState('');
  const [errores, setErrores] = useState({});

  const [enviando, setEnviando] = useState(false);
  const solicitudEnCurso = useRef(false);
  const [rechazo, setRechazo] = useState(null);

  const [bloqueo, setBloqueo] = useState(null);
  const bloqueoVisible = bloqueo && bloqueo.usuario === nombreUsuario.trim() ? bloqueo : null;
  const segundosRestantes = useSegundosRestantes(bloqueoVisible ? bloqueoVisible.fin : null);

  const campoUsuario = useRef(null);
  const campoCredencial = useRef(null);

  function cambiarNombreUsuario(event) {
    setNombreUsuario(event.target.value);
    setErrores(anteriores => ({ ...anteriores, nombreUsuario: undefined }));
    setRechazo(null);
  }

  function cambiarCredencial(event) {
    setCredencial(event.target.value);
    setErrores(anteriores => ({ ...anteriores, credencial: undefined }));
  }

  // SCRUM-55: Flujo de autenticación exitosa:
  //   1. Se borran de memoria la contraseña, los errores y el bloqueo anterior.
  //   2. alIngresar() (definido en App) carga la sesión desde /api/inicio y
  //      cambia la pantalla a la página de inicio.
  //   3. Si ese paso falla, el error se informa aquí con un mensaje propio.
  //      Antes, ese error llegaba a procesarRechazo() y se mostraba como si las
  //      credenciales hubieran fallado; y si /api/inicio respondía 401 no se
  //      mostraba nada y el formulario parecía no reaccionar.
  async function procesarExito() {
    setCredencial('');
    setErrores({});
    setBloqueo(null);
    try {
      await alIngresar();
    } catch (error) {
      setRechazo({ tipo: 'sesion', mensaje: mensajeSesionNoAbierta(error) });
    }
  }

  function procesarRechazo(error, usuario) {
    const tipo = clasificarRechazo(error.status);
    setRechazo({ tipo, mensaje: error.message });
    const fin = tipo === 'bloqueo' ? calcularFinBloqueo(error.data) : null;
    setBloqueo(fin ? { usuario, fin, duracionSegundos: Math.ceil((fin - Date.now()) / 1000) } : null);
  }

  async function enviar(event) {
    event.preventDefault();
    if (solicitudEnCurso.current) return;

    const erroresEncontrados = validarCredenciales({ nombreUsuario, credencial });
    setErrores(erroresEncontrados);
    if (erroresEncontrados.nombreUsuario) { campoUsuario.current.focus(); return; }
    if (erroresEncontrados.credencial) { campoCredencial.current.focus(); return; }

    const usuario = nombreUsuario.trim();
    solicitudEnCurso.current = true;
    setEnviando(true);
    setRechazo(null);
    try {
      await solicitar('/login', { method: 'POST', tiempoLimiteMs: TIEMPO_LIMITE_LOGIN_MS,
        body: JSON.stringify({ nombreUsuario: usuario, credencial }) });
      await procesarExito();
    } catch (error) {
      procesarRechazo(error, usuario);
    } finally {
      solicitudEnCurso.current = false;
      setEnviando(false);
    }
  }

  return <form onSubmit={enviar} className="login-form" noValidate aria-busy={enviando}>
    <h2>Iniciar sesión</h2>
    <p className="muted">Ingresa con tu cuenta de farmacia.</p>
    <label htmlFor="usuario">Usuario</label>
    <input id="usuario" ref={campoUsuario} autoComplete="username" required maxLength={MAX_LONGITUD_USUARIO}
      value={nombreUsuario} onChange={cambiarNombreUsuario} readOnly={enviando}
      aria-invalid={Boolean(errores.nombreUsuario)}
      aria-describedby={errores.nombreUsuario ? 'usuario-error' : undefined} />
    <ErrorCampo id="usuario-error" mensaje={errores.nombreUsuario} />
    <label htmlFor="credencial">Contraseña</label>
    <input id="credencial" ref={campoCredencial} type="password" autoComplete="current-password" required
      maxLength={MAX_BYTES_CREDENCIAL} value={credencial} onChange={cambiarCredencial} readOnly={enviando}
      aria-invalid={Boolean(errores.credencial)}
      aria-describedby={errores.credencial ? 'credencial-error' : undefined} />
    <ErrorCampo id="credencial-error" mensaje={errores.credencial} />
    {rechazo && <AvisoServidor rechazo={rechazo} />}
    {bloqueoVisible && <AvisoBloqueo bloqueo={bloqueoVisible} segundosRestantes={segundosRestantes} />}
    <button disabled={enviando} type="submit">{enviando
      ? <>Comprobando…<span className="button-spinner" aria-hidden="true" /></>
      : <>Iniciar sesión<span aria-hidden="true"> →</span></>}</button>
  </form>;
}
