import { useEffect, useState } from 'react';

export function calcularFinBloqueo(respuesta) {
  if (!respuesta?.bloqueadoHasta || !respuesta?.horaServidor) return null;
  const duracion = new Date(respuesta.bloqueadoHasta) - new Date(respuesta.horaServidor);
  if (!Number.isFinite(duracion) || duracion <= 0) return null;
  return Date.now() + duracion;
}

function segundosHasta(finBloqueo) {
  return finBloqueo ? Math.max(0, Math.ceil((finBloqueo - Date.now()) / 1000)) : 0;
}

export function useSegundosRestantes(finBloqueo) {
  const [, setPulso] = useState(0);

  useEffect(() => {
    if (!finBloqueo) return;
    const temporizador = setInterval(() => {
      setPulso(pulso => pulso + 1);
      if (Date.now() >= finBloqueo) clearInterval(temporizador);
    }, 1000);
    return () => clearInterval(temporizador);
  }, [finBloqueo]);

  return segundosHasta(finBloqueo);
}

export function formatearTiempo(segundos) {
  const total = Math.max(0, Math.floor(segundos));
  const minutos = Math.floor(total / 60);
  const resto = String(total % 60).padStart(2, '0');
  return `${minutos}:${resto}`;
}

export function describirTiempo(segundos) {
  const total = Math.max(0, Math.floor(segundos));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  const partes = [];
  if (minutos) partes.push(`${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`);
  if (resto || !minutos) partes.push(`${resto} ${resto === 1 ? 'segundo' : 'segundos'}`);
  return partes.join(' y ');
}

export function formatearHora(instante) {
  return new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' }).format(new Date(instante));
}
