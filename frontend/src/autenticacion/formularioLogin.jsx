import React, { useRef, useState } from 'react';
import { solicitar } from './apiAutenticacion.js';
import { calcularFinBloqueo, useSegundosRestantes } from './tiempoBloqueo.js';
// SCRUM-50: Las reglas y los límites ahora vienen de validacionLogin.js.
import { MAX_BYTES_CREDENCIAL, MAX_LONGITUD_USUARIO, validarCredenciales } from './validacionLogin.js';

function AvisoBloqueo({ segundosRestantes }) {
  return <p role="status">{segundosRestantes > 0
    ? `Tiempo restante aproximado ${Math.floor(segundosRestantes / 60)} min ${segundosRestantes % 60} s`
    : 'El tiempo indicado terminó. Puedes volver a intentarlo.'}</p>;
}

// SCRUM-50: Componente nuevo para el mensaje de error de cada campo. El id permite
// enlazarlo al input con aria-describedby, así un lector de pantalla lo lee al
// llegar al campo.
function ErrorCampo({ id, mensaje }) {
  if (!mensaje) return null;
  return <p id={id} className="field-error">{mensaje}</p>;
}

export function FormularioLogin({ alIngresar }) {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [credencial, setCredencial] = useState('');
  // SCRUM-50: Estado nuevo con los errores de validación de cada campo.
  const [errores, setErrores] = useState({});

  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const [finBloqueo, setFinBloqueo] = useState(null);
  const segundosRestantes = useSegundosRestantes(finBloqueo);

  // SCRUM-50: Referencias a los inputs para poner el foco en el primer campo
  // con error cuando la validación falla.
  const campoUsuario = useRef(null);
  const campoCredencial = useRef(null);

  // SCRUM-50: Al corregir un campo se borra su mensaje de error, para no seguir
  // mostrando un aviso que ya no aplica.
  function cambiarNombreUsuario(event) {
    setNombreUsuario(event.target.value);
    setErrores(anteriores => ({ ...anteriores, nombreUsuario: undefined }));
    setMensaje('');
    setFinBloqueo(null);
  }

  function cambiarCredencial(event) {
    setCredencial(event.target.value);
    setErrores(anteriores => ({ ...anteriores, credencial: undefined }));
  }

  async function procesarExito() {
    setCredencial('');
    await alIngresar();
  }

  function procesarRechazo(error) {
    setMensaje(error.message);
    setFinBloqueo(calcularFinBloqueo(error.data));
  }

  async function enviar(event) {
    event.preventDefault();

    // SCRUM-50: Control del envío. Primero se valida en el cliente; si hay
    // errores se muestran, se enfoca el primer campo inválido y NO se llama
    // a la API.
    const erroresEncontrados = validarCredenciales({ nombreUsuario, credencial });
    setErrores(erroresEncontrados);
    if (erroresEncontrados.nombreUsuario) { campoUsuario.current.focus(); return; }
    if (erroresEncontrados.credencial) { campoCredencial.current.focus(); return; }

    setEnviando(true);
    setMensaje('');
    try {
      // SCRUM-50: Se envía el usuario sin espacios al inicio ni al final. El backend
      // también lo recorta; así lo que se envía coincide con lo que se validó.
      await solicitar('/login', { method: 'POST', body: JSON.stringify({ nombreUsuario: nombreUsuario.trim(), credencial }) });
      await procesarExito();
    } catch (error) {
      procesarRechazo(error);
    } finally {
      setEnviando(false);
    }
  }

  // SCRUM-50: "noValidate" desactiva los globos de validación del navegador, que
  // cambian según el navegador y el idioma, y deja que se muestren los mensajes
  // propios. "required" se mantiene para que los lectores de pantalla anuncien
  // que el campo es obligatorio. aria-invalid marca el campo con error.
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
    {mensaje && <div className="notice" role="alert">{mensaje}</div>}
    {finBloqueo && <AvisoBloqueo segundosRestantes={segundosRestantes} />}
    <button disabled={enviando} type="submit">{enviando ? 'Comprobando…' : 'Iniciar sesión'}<span aria-hidden="true"> →</span></button>
  </form>;
}
