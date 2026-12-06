import React, { useRef, useState } from 'react';
import { solicitar } from './apiAutenticacion.js';
import { calcularFinBloqueo, useSegundosRestantes } from './tiempoBloqueo.js';
import { MAX_BYTES_CREDENCIAL, MAX_LONGITUD_USUARIO, validarCredenciales } from './validacionLogin.js';

// SCRUM-51: Clasifica la respuesta del backend según el código HTTP del contrato
// de /api/login (controladorAutenticacion.js):
//   423 → acceso bloqueado (quinto fallo o bloqueo vigente, RF-03)
//   401 → usuario o contraseña incorrectos
//   400 → datos rechazados por la validación del servidor
//   0   → sin conexión con el servidor (lo asigna apiAutenticacion.js)
//   otro → error del servidor (503, 500, …)
// El texto que se muestra es siempre el que envía el backend; el tipo solo
// decide el estilo del aviso.
function clasificarRechazo(status) {
  if (status === 423) return 'bloqueo';
  if (status === 401) return 'credenciales';
  if (status === 400) return 'datos';
  if (status === 0) return 'conexion';
  return 'servidor';
}

// SCRUM-51: Títulos cortos para que el usuario entienda de un vistazo qué pasó.
// El detalle es el mensaje del backend, que va debajo.
const TITULOS_RECHAZO = {
  bloqueo: 'Acceso bloqueado temporalmente',
  credenciales: 'No se pudo iniciar sesión',
  datos: 'Revisa los datos ingresados',
  conexion: 'Sin conexión con el servidor',
  servidor: 'Error del servidor'
};

// SCRUM-51: Reemplaza el <div className="notice"> que mostraba solo el texto.
// role="alert" hace que los lectores de pantalla lo anuncien apenas aparece.
// El bloqueo usa una variante visual distinta (notice-bloqueo) para diferenciarlo
// de un simple error de contraseña.
function AvisoServidor({ rechazo }) {
  return <div className={`notice notice-${rechazo.tipo}`} role="alert">
    <strong className="notice-title">{TITULOS_RECHAZO[rechazo.tipo]}</strong>
    <span>{rechazo.mensaje}</span>
  </div>;
}

function AvisoBloqueo({ segundosRestantes }) {
  return <p role="status">{segundosRestantes > 0
    ? `Tiempo restante aproximado ${Math.floor(segundosRestantes / 60)} min ${segundosRestantes % 60} s`
    : 'El tiempo indicado terminó. Puedes volver a intentarlo.'}</p>;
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
  // SCRUM-51: "mensaje" (solo texto) pasa a ser "rechazo": { tipo, mensaje }.
  // null significa que no hay aviso del servidor que mostrar.
  const [rechazo, setRechazo] = useState(null);

  const [finBloqueo, setFinBloqueo] = useState(null);
  const segundosRestantes = useSegundosRestantes(finBloqueo);

  const campoUsuario = useRef(null);
  const campoCredencial = useRef(null);

  function cambiarNombreUsuario(event) {
    setNombreUsuario(event.target.value);
    setErrores(anteriores => ({ ...anteriores, nombreUsuario: undefined }));
    setRechazo(null);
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

  // SCRUM-51: Se guarda el tipo junto con el mensaje del backend. El tiempo de
  // bloqueo solo se calcula cuando el servidor respondió 423; con cualquier otra
  // respuesta se borra un bloqueo anterior que pudiera seguir en pantalla.
  function procesarRechazo(error) {
    const tipo = clasificarRechazo(error.status);
    setRechazo({ tipo, mensaje: error.message });
    setFinBloqueo(tipo === 'bloqueo' ? calcularFinBloqueo(error.data) : null);
  }

  async function enviar(event) {
    event.preventDefault();

    const erroresEncontrados = validarCredenciales({ nombreUsuario, credencial });
    setErrores(erroresEncontrados);
    if (erroresEncontrados.nombreUsuario) { campoUsuario.current.focus(); return; }
    if (erroresEncontrados.credencial) { campoCredencial.current.focus(); return; }

    setEnviando(true);
    setRechazo(null);
    try {
      await solicitar('/login', { method: 'POST', body: JSON.stringify({ nombreUsuario: nombreUsuario.trim(), credencial }) });
      await procesarExito();
    } catch (error) {
      procesarRechazo(error);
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
    {finBloqueo && <AvisoBloqueo segundosRestantes={segundosRestantes} />}
    <button disabled={enviando} type="submit">{enviando ? 'Comprobando…' : 'Iniciar sesión'}<span aria-hidden="true"> →</span></button>
  </form>;
}
