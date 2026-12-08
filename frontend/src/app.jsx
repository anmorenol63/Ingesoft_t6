import React from 'react';
import { FormularioLogin } from './autenticacion/formularioLogin.jsx';
import { MensajesLogin } from './autenticacion/mensajesLogin.jsx';
import { EstadoServidor } from './shared/estadoServidor.jsx';
import { Marca } from './shared/marca.jsx';

// SCRUM-71: App se simplifica según la decisión D7 (sin sesión ni token después
// de entrar). Se eliminan:
//   - la carga de la sesión con GET /api/inicio al abrir la página,
//   - la página de inicio (PaginaInicio), los avisos y el chat,
//   - el cierre de sesión (POST /api/logout).
// La aplicación es solo la pantalla de inicio de sesión. El resultado exitoso lo
// muestra FormularioLogin.
export function App() {
  return <main className="login-layout">
    <section className="login-story">
      <Marca />
      <MensajesLogin />
      <p className="academic">Ingeniería de Software I · Universidad Nacional de Colombia</p>
    </section>
    <section className="login-panel">
      <div className="login-card">
        <Marca />
        <FormularioLogin />
        <EstadoServidor />
      </div>
    </section>
  </main>;
}
