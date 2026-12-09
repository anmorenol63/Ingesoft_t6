// Pantalla de inicio de sesión: la columna de la marca con la fotografía
// y la tarjeta con el formulario (docs/design/03_Guía_visual_del_login.md).

import { useState } from 'react';
import FormularioLogin from './formularioLogin.jsx';
import { iniciarSesion } from './apiAutenticacion.js';
import './inicioSesion.css';

function PaginaInicioSesion() {
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);

  async function manejarEnvio(datos) {
    setEnviando(true);
    setResultado(null);
    const respuesta = await iniciarSesion(datos);
    setResultado(respuesta);
    setEnviando(false);
  }

  return (
    <main className="inicio-sesion">
      <section className="inicio-sesion__marca">
        <div className="marca">
          <img className="marca__emblema" src="/imagenes/emblemaPharmasyst.png" alt="" />
          <div>
            <p className="marca__nombre">Pharmasyst</p>
            <p className="marca__descripcion">Inventario farmacéutico</p>
          </div>
        </div>

        <div className="inicio-sesion__mensaje">
          <h2 className="inicio-sesion__titular">El cuidado empieza con el control.</h2>
          <p className="inicio-sesion__subtitulo">Lotes, vencimientos y movimientos en un solo lugar.</p>
        </div>

        <p className="inicio-sesion__creditos">Ingeniería de Software I · Universidad Nacional de Colombia</p>
      </section>

      <section className="inicio-sesion__panel">
        <div className="tarjeta-login">
          <div className="tarjeta-login__marca">
            <img className="tarjeta-login__emblema" src="/imagenes/emblemaPharmasyst.png" alt="" />
            <span className="marca__nombre marca__nombre--oscuro">Pharmasyst</span>
          </div>
          <hr className="tarjeta-login__separador" />
          <h1 className="tarjeta-login__titulo">Iniciar sesión</h1>
          <p className="tarjeta-login__subtitulo">Ingresa con tu cuenta de farmacia.</p>

          <FormularioLogin alEnviar={manejarEnvio} enviando={enviando} />

          {/* Los estilos según el codigo se agregan en FE-05. */}
          {resultado && (
            <p className="aviso aviso--tecnico" role="status">{resultado.mensaje}</p>
          )}
        </div>
      </section>
    </main>
  );
}

export default PaginaInicioSesion;
