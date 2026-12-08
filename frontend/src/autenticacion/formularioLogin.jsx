import React, { useEffect, useRef, useState } from 'react';
import { enviarCredenciales } from './apiAutenticacion.js';
import { calcularFinBloqueo, describirTiempo, formatearHora, formatearTiempo, useSegundosRestantes } from './tiempoBloqueo.js';
import { MAX_BYTES_CREDENCIAL, MAX_LONGITUD_USUARIO, validarCredenciales } from './validacionLogin.js';


const AVISOS = {
  credenciales: { titulo: 'No se pudo iniciar sesión', ayuda: 'Revisa tu usuario y tu contraseña.', estilo: 'credenciales' },
  'bloqueo-activado': { titulo: 'Cuenta bloqueada temporalmente', ayuda: 'Se alcanzaron cinco intentos fallidos consecutivos.', estilo: 'bloqueo' },
  'bloqueo-vigente': { titulo: 'Tu cuenta sigue bloqueada', ayuda: 'Espera a que termine el bloqueo para volver a intentarlo.', estilo: 'bloqueo' },
  datos: { titulo: 'Revisa los datos ingresados', ayuda: null, estilo: 'datos' },
  servidor: { titulo: 'Error técnico', ayuda: 'Tu intento no se completó. Si el problema continúa, avisa al administrador del sistema.', estilo: 'servidor' },
  conexion: { titulo: 'Sin conexión con el servidor', ayuda: null, estilo: 'conexion' }
};

function AvisoResultado({ resultado }) {
  const aviso = AVISOS[resultado.tipo] ?? AVISOS.servidor;
  return <div className={`notice notice-${aviso.estilo} notice-${resultado.tipo}`} role="alert">
    <strong className="notice-title">{aviso.titulo}</strong>
    <span>{resultado.mensaje}</span>
    {aviso.ayuda && <span className="notice-help">{aviso.ayuda}</span>}
  </div>;
}

function ResultadoExitoso({ resultado, alVolver }) {
  const titulo = useRef(null);
  useEffect(() => { titulo.current?.focus(); }, []);
  const nombre = resultado.usuario?.nombre;
  return <div className="login-success">
    <div className="notice notice-exito" role="status">
      <strong className="notice-title" ref={titulo} tabIndex={-1}>{resultado.mensaje}</strong>
      <span>{nombre ? `Bienvenido, ${nombre}.` : 'Ingresaste correctamente al sistema.'}</span>
    </div>
    <button type="button" className="secondary-action" onClick={alVolver}>Iniciar sesión con otra cuenta</button>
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

export function FormularioLogin({ alIngresar, alEnviar = enviarCredenciales }) {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [credencial, setCredencial] = useState('');
  const [errores, setErrores] = useState({});

  const [enviando, setEnviando] = useState(false);
  const solicitudEnCurso = useRef(false);
  const [rechazo, setRechazo] = useState(null);
  const [exito, setExito] = useState(null);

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

  function procesarExito(resultado) {
    setCredencial('');
    setErrores({});
    setRechazo(null);
    setBloqueo(null);
    setExito(resultado);
    alIngresar?.(resultado);
  }

  function volverAlFormulario() {
    setExito(null);
    setNombreUsuario('');
  }

  function procesarRechazo(resultado, usuario) {
    setRechazo(resultado);
    const esBloqueo = resultado.tipo === 'bloqueo-activado' || resultado.tipo === 'bloqueo-vigente';
    const fin = esBloqueo ? calcularFinBloqueo(resultado.datos) : null;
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
      const resultado = await alEnviar({ nombreUsuario: usuario, credencial });
      if (resultado.tipo === 'exito') procesarExito(resultado);
      else procesarRechazo(resultado, usuario);
    } catch {
      procesarRechazo({ tipo: 'servidor', mensaje: 'Ocurrió un error inesperado. Intenta nuevamente.', datos: {} }, usuario);
    } finally {
      solicitudEnCurso.current = false;
      setEnviando(false);
    }
  }

  if (exito) return <ResultadoExitoso resultado={exito} alVolver={volverAlFormulario} />;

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
    {rechazo && <AvisoResultado resultado={rechazo} />}
    {bloqueoVisible && <AvisoBloqueo bloqueo={bloqueoVisible} segundosRestantes={segundosRestantes} />}
    <button disabled={enviando} type="submit">{enviando
      ? <>Comprobando…<span className="button-spinner" aria-hidden="true" /></>
      : <>Iniciar sesión<span aria-hidden="true"> →</span></>}</button>
  </form>;
}
