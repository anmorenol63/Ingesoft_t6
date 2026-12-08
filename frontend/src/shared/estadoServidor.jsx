import React, { useCallback, useEffect, useState } from 'react';
import { consultarSalud } from './salud.js';

export function EstadoServidor() {
  const [estado, setEstado] = useState('comprobando');
  const [detalle, setDetalle] = useState(null);

  const comprobar = useCallback(async () => {
    setEstado('comprobando');
    setDetalle(null);
    const resultado = await consultarSalud();
    setEstado(resultado.conectado ? 'conectado' : 'sin-conexion');
    setDetalle(resultado.detalle);
  }, []);

  useEffect(() => { comprobar(); }, [comprobar]);

  const textos = {
    comprobando: 'Comprobando conexión con el servidor…',
    conectado: 'Servidor conectado',
    'sin-conexion': 'Sin conexión con el servidor'
  };

  return <div className={`server-status is-${estado}`} aria-live="polite" data-testid="estado-servidor">
    <span className="server-status-dot" aria-hidden="true" />
    <div className="server-status-text">
      <strong>{textos[estado]}</strong>
      {detalle && <span>{detalle}</span>}
    </div>
    {estado === 'sin-conexion' && <button type="button" className="server-status-retry" onClick={comprobar}>Reintentar</button>}
  </div>;
}
