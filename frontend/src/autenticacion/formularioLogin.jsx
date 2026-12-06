import React, { useRef, useState } from 'react';
import { solicitar } from './apiAutenticacion.js';
import { calcularFinBloqueo, describirTiempo, formatearHora, formatearTiempo, useSegundosRestantes } from './tiempoBloqueo.js';
import { MAX_BYTES_CREDENCIAL, MAX_LONGITUD_USUARIO, validarCredenciales } from './validacionLogin.js';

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
  servidor: 'Error del servidor'
};

function AvisoServidor({ rechazo }) {
  return <div className={`notice notice-${rechazo.tipo}`} role="alert">
    <strong className="notice-title">{TITULOS_RECHAZO[rechazo.tipo]}</strong>
    <span>{rechazo.mensaje}</span>
  </div>;
}

// SCRUM-52: Reemplaza el <p role="status"> anterior, que cambiaba su texto cada
// segundo. Con role="status", los lectores de pantalla anunciaban el tiempo
// en cada cambio durante los cinco minutos. Ahora hay dos partes:
//   - Un reloj visible (role="timer"), que por defecto NO se anuncia en cada
//     cambio. Su aria-label describe el tiempo en palabras.
//   - Un mensaje con role="status" que solo cambia dos veces: al empezar el
//     bloqueo (con la hora aproximada de fin) y cuando el tiempo termina.
// La barra muestra visualmente cuánto falta y es decorativa (aria-hidden).
// El contador solo informa: quien decide si se puede volver a intentar es
// siempre el backend.
function AvisoBloqueo({ bloqueo, segundosRestantes }) {
  if (segundosRestantes === 0) {
    return <div className="lock-timer is-finished">
      <p role="status">El tiempo de bloqueo terminó. Puedes volver a intentarlo.</p>
    </div>;
  }

  const porcentaje = Math.min(100, (segundosRestantes / bloqueo.duracionSegundos) * 100);
  // SCRUM-52: En español de Colombia la hora termina en "p. m." o "a. m.", así
  // que no se agrega otro punto al final de la frase.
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
  const [rechazo, setRechazo] = useState(null);

  // SCRUM-52: "finBloqueo" (solo la hora de fin) pasa a ser "bloqueo":
  // { usuario, fin, duracionSegundos }. Se guarda para qué cuenta se informó el
  // bloqueo, porque el RF-03 bloquea cuentas y no navegadores, y la duración
  // total para dibujar la barra de progreso.
  const [bloqueo, setBloqueo] = useState(null);
  // SCRUM-52: El contador solo se muestra si el campo Usuario contiene la cuenta
  // bloqueada. Antes, cualquier cambio en el campo borraba el contador; ahora, si
  // se corrige un error de escritura y se vuelve a la misma cuenta, el tiempo
  // restante reaparece, porque el bloqueo sigue vigente en el servidor.
  const bloqueoVisible = bloqueo && bloqueo.usuario === nombreUsuario.trim() ? bloqueo : null;
  const segundosRestantes = useSegundosRestantes(bloqueoVisible ? bloqueoVisible.fin : null);

  const campoUsuario = useRef(null);
  const campoCredencial = useRef(null);

  // SCRUM-52: Ya no se borra el bloqueo al escribir en el campo Usuario (ver
  // "bloqueoVisible"). El aviso del servidor sí se borra, como antes.
  function cambiarNombreUsuario(event) {
    setNombreUsuario(event.target.value);
    setErrores(anteriores => ({ ...anteriores, nombreUsuario: undefined }));
    setRechazo(null);
  }

  function cambiarCredencial(event) {
    setCredencial(event.target.value);
    setErrores(anteriores => ({ ...anteriores, credencial: undefined }));
  }

  async function procesarExito() {
    setCredencial('');
    setBloqueo(null);
    await alIngresar();
  }

  // SCRUM-52: Con un 423 se guarda el bloqueo junto con la cuenta que lo recibió.
  // Si el servidor no envía fechas válidas, se muestra solo el aviso, sin contador.
  function procesarRechazo(error, usuario) {
    const tipo = clasificarRechazo(error.status);
    setRechazo({ tipo, mensaje: error.message });
    const fin = tipo === 'bloqueo' ? calcularFinBloqueo(error.data) : null;
    setBloqueo(fin ? { usuario, fin, duracionSegundos: Math.ceil((fin - Date.now()) / 1000) } : null);
  }

  async function enviar(event) {
    event.preventDefault();

    const erroresEncontrados = validarCredenciales({ nombreUsuario, credencial });
    setErrores(erroresEncontrados);
    if (erroresEncontrados.nombreUsuario) { campoUsuario.current.focus(); return; }
    if (erroresEncontrados.credencial) { campoCredencial.current.focus(); return; }

    const usuario = nombreUsuario.trim();
    setEnviando(true);
    setRechazo(null);
    try {
      await solicitar('/login', { method: 'POST', body: JSON.stringify({ nombreUsuario: usuario, credencial }) });
      await procesarExito();
    } catch (error) {
      procesarRechazo(error, usuario);
    } finally {
      setEnviando(false);
    }
  }

  return <form onSubmit={enviar} className="login-form" noValidate>
    <h2>Iniciar sesión</h2>
    <p className="muted">Ingresa con tu cuenta de farmacia.</p>
    <label htmlFor="usuario">Usuario</label>
    <input id="usuario" ref={campoUsuario} autoComplete="username" required maxLength={MAX_LONGITUD_USUARIO}
      value={nombreUsuario} onChange={cambiarNombreUsuario}
      aria-invalid={Boolean(errores.nombreUsuario)}
      aria-describedby={errores.nombreUsuario ? 'usuario-error' : undefined} />
    <ErrorCampo id="usuario-error" mensaje={errores.nombreUsuario} />
    <label htmlFor="credencial">Contraseña</label>
    <input id="credencial" ref={campoCredencial} type="password" autoComplete="current-password" required
      maxLength={MAX_BYTES_CREDENCIAL} value={credencial} onChange={cambiarCredencial}
      aria-invalid={Boolean(errores.credencial)}
      aria-describedby={errores.credencial ? 'credencial-error' : undefined} />
    <ErrorCampo id="credencial-error" mensaje={errores.credencial} />
    {rechazo && <AvisoServidor rechazo={rechazo} />}
    {bloqueoVisible && <AvisoBloqueo bloqueo={bloqueoVisible} segundosRestantes={segundosRestantes} />}
    <button disabled={enviando} type="submit">{enviando ? 'Comprobando…' : 'Iniciar sesión'}<span aria-hidden="true"> →</span></button>
  </form>;
}
