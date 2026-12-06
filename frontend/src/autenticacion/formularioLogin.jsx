import React, { useState } from 'react';
import { solicitar } from './apiAutenticacion.js';
import { calcularFinBloqueo, useSegundosRestantes } from './tiempoBloqueo.js';

// SCRUM-49: Los límites estaban escritos directamente en los inputs (80 y 1024).
// Ahora son constantes con nombre (UPPER_SNAKE_CASE, según el ADR-0004) y coinciden
// con la validación del backend en controladorAutenticacion.js.
const MAX_LONGITUD_USUARIO = 80;
const MAX_LONGITUD_CREDENCIAL = 1024;

// SCRUM-49: Componente extraído. Antes este texto se armaba dentro del return del
// formulario. Solo dibuja la espera: quien decide si se puede volver a intentar
// es siempre el backend (REST-01 del RF-03).
function AvisoBloqueo({ segundosRestantes }) {
  return <p role="status">{segundosRestantes > 0
    ? `Tiempo restante aproximado ${Math.floor(segundosRestantes / 60)} min ${segundosRestantes % 60} s`
    : 'El tiempo indicado terminó. Puedes volver a intentarlo.'}</p>;
}

export function FormularioLogin({ alIngresar }) {
  // SCRUM-49: El estado se ordena en tres grupos: datos del formulario,
  // estado del envío y bloqueo informado por el servidor.
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [credencial, setCredencial] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const [finBloqueo, setFinBloqueo] = useState(null);
  // SCRUM-49: El contador ahora viene del hook useSegundosRestantes (tiempoBloqueo.js).
  const segundosRestantes = useSegundosRestantes(finBloqueo);

  // SCRUM-49: Los manejadores de cambio salen del JSX a funciones con nombre.
  // El comportamiento es el mismo que antes.
  function cambiarNombreUsuario(event) {
    setNombreUsuario(event.target.value);
    setMensaje('');
    setFinBloqueo(null);
  }

  function cambiarCredencial(event) {
    setCredencial(event.target.value);
  }

  // SCRUM-49: Nombres alineados con el diseño 02: el backend responde con un
  // ResultadoAutenticacion. Se separa qué hacer en caso de éxito y de rechazo.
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
    setEnviando(true);
    setMensaje('');
    try {
      await solicitar('/login', { method: 'POST', body: JSON.stringify({ nombreUsuario, credencial }) });
      await procesarExito();
    } catch (error) {
      procesarRechazo(error);
    } finally {
      setEnviando(false);
    }
  }

  return <form onSubmit={enviar} className="login-form">
    <h2>Iniciar sesión</h2>
    <p className="muted">Ingresa con tu cuenta de farmacia.</p>
    <label htmlFor="usuario">Usuario</label>
    <input id="usuario" autoComplete="username" required maxLength={MAX_LONGITUD_USUARIO}
      value={nombreUsuario} onChange={cambiarNombreUsuario} />
    <label htmlFor="credencial">Contraseña</label>
    <input id="credencial" type="password" autoComplete="current-password" required
      maxLength={MAX_LONGITUD_CREDENCIAL} value={credencial} onChange={cambiarCredencial} />
    {mensaje && <div className="notice" role="alert">{mensaje}</div>}
    {finBloqueo && <AvisoBloqueo segundosRestantes={segundosRestantes} />}
    <button disabled={enviando} type="submit">{enviando ? 'Comprobando…' : 'Iniciar sesión'}<span aria-hidden="true"> →</span></button>
  </form>;
}
