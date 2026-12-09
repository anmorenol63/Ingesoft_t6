// Componente principal. Por ahora muestra si el frontend se comunica con el backend;
// el formulario de inicio de sesión se agrega en FE-02.

import { useEffect, useState } from 'react';
import { consultarSaludBackend } from './shared/apiSalud.js';
import { URL_API } from './configuracion.js';

const TEXTO_ESTADO = {
  revisando: 'Revisando la conexión con el backend…',
  activo: 'Backend conectado',
  sinConexion: 'No hay conexión con el backend',
};

function App() {
  const [estadoBackend, setEstadoBackend] = useState('revisando');

  useEffect(() => {
    consultarSaludBackend().then((activo) => {
      setEstadoBackend(activo ? 'activo' : 'sinConexion');
    });
  }, []);

  return (
    <main className="pagina-inicial">
      <section className="tarjeta">
        <img className="tarjeta__emblema" src="/imagenes/emblemaPharmasyst.png" alt="" />
        <h1 className="tarjeta__titulo">Pharmasyst</h1>
        <p className="tarjeta__texto">Inventario farmacéutico</p>
        <p className={'estado-backend estado-backend--' + estadoBackend}>{TEXTO_ESTADO[estadoBackend]}</p>
        <p className="tarjeta__detalle">{URL_API}</p>
      </section>
    </main>
  );
}

export default App;
