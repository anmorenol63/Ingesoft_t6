// Pantalla de inicio de sesión: la columna de la marca con la fotografía
// y la tarjeta con el formulario (docs/design/03_Guía_visual_del_login.md).

import { useEffect, useState } from 'react';
import FormularioLogin from './formularioLogin.jsx';
import { iniciarSesion } from './apiAutenticacion.js';
import AvisoAutenticacion from './avisoAutenticacion.jsx';
import './inicioSesion.css';

// Fotografías de la columna de la marca; si hay más de una, se alternan con un fundido.
// Para agregar otra basta con subirla a public/imagenes y escribir su ruta aquí.
const IMAGENES_FONDO = ['/imagenes/fondoFarmacia.jpeg', '/imagenes/fondoFarmacia2.jpeg'];
const SEGUNDOS_POR_IMAGEN = 15;

const FRASES = [
  { titular: 'Pharmasyst, tu mejor inventario.', subtitulo: 'Todo tu inventario farmacéutico en un solo lugar.' },
  { titular: 'El cuidado empieza con el control.', subtitulo: 'Cada acceso, protegido.' },
  { titular: 'Tu farmacia, siempre en orden.', subtitulo: 'Un sistema pensado para tu equipo de farmacia.' },
  { titular: 'Seguridad en cada ingreso.', subtitulo: 'Tu cuenta se protege tras varios intentos fallidos.' },
];
const SEGUNDOS_POR_FRASE = 8;

// Devuelve un índice que avanza solo cada cierto número de segundos.
function useIndiceRotativo(cantidad, segundos) {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    const intervalo = setInterval(() => {
      setIndice((actual) => (actual + 1) % cantidad);
    }, segundos * 1000);
    return () => clearInterval(intervalo);
  }, [cantidad, segundos]);

  return indice;
}

function PaginaInicioSesion() {
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const indiceImagen = useIndiceRotativo(IMAGENES_FONDO.length, SEGUNDOS_POR_IMAGEN);
  const indiceFrase = useIndiceRotativo(FRASES.length, SEGUNDOS_POR_FRASE);
  const frase = FRASES[indiceFrase];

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
        <div className="marca-fondos" aria-hidden="true">
          {IMAGENES_FONDO.map((imagen, indice) => (
            <div
              key={imagen}
              className={'marca-fondo' + (indice === indiceImagen ? ' marca-fondo--visible' : '')}
              style={{ backgroundImage: 'url(' + imagen + ')' }}
            />
          ))}
        </div>

        <div className="marca">
          <img className="marca__emblema" src="/imagenes/emblemaPharmasyst.png" alt="" />
          <div>
            <p className="marca__nombre">Pharmasyst</p>
            <p className="marca__descripcion">Inventario farmacéutico</p>
          </div>
        </div>

        <div className="inicio-sesion__mensaje">
          {/* La key hace que la frase nueva entre con su animación. */}
          <div className="frase" key={indiceFrase}>
            <span className="frase__linea" aria-hidden="true" />
            <h2 className="inicio-sesion__titular">{frase.titular}</h2>
            <p className="inicio-sesion__subtitulo">{frase.subtitulo}</p>
          </div>
          <div className="frase__puntos" aria-hidden="true">
            {FRASES.map((item, indice) => (
              <span
                key={item.titular}
                className={'frase__punto' + (indice === indiceFrase ? ' frase__punto--activo' : '')}
              />
            ))}
          </div>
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

          {resultado && <AvisoAutenticacion resultado={resultado} />}
        </div>
      </section>
    </main>
  );
}

export default PaginaInicioSesion;
