import React from 'react';
import { FormularioLogin } from './autenticacion/formularioLogin.jsx';
import { MensajesLogin } from './autenticacion/mensajesLogin.jsx';
import { EstadoServidor } from './shared/estadoServidor.jsx';
import { Marca } from './shared/marca.jsx';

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
