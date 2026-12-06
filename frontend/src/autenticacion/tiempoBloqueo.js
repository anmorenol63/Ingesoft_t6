import { useEffect, useState } from 'react';

export function calcularFinBloqueo(respuesta) {
  if (!respuesta?.bloqueadoHasta || !respuesta?.horaServidor) return null;
  const duracion = new Date(respuesta.bloqueadoHasta) - new Date(respuesta.horaServidor);
  return Date.now() + duracion;
}

export function useSegundosRestantes(finBloqueo) {
  const [restante, setRestante] = useState(0);

  useEffect(() => {
    if (!finBloqueo) return;
    const actualizar = () => setRestante(Math.max(0, Math.ceil((finBloqueo - Date.now()) / 1000)));
    actualizar();
    const temporizador = setInterval(actualizar, 1000);
    return () => clearInterval(temporizador);
  }, [finBloqueo]);

  return restante;
}
