import React from 'react';

// SCRUM-68: Logo y nombre de la aplicación. Se separa en shared/ porque lo usan
// varias partes de la pantalla (el panel de la izquierda y la tarjeta del login).
export function Marca() {
  return <div className="brand">
    <img className="brand-symbol" src="/images/pharmasystEmblem.png" alt="" />
    <div><strong>Pharmasyst</strong><small>Inventario farmacéutico</small></div>
  </div>;
}
