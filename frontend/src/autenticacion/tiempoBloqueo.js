import { useEffect, useState } from 'react';

// SCRUM-52: Además de devolver null cuando faltan datos, ahora también lo hace si
// las fechas del servidor no son válidas o la duración no es positiva. Antes,
// una fecha inválida producía NaN y el contador mostraba "NaN min NaN s".
export function calcularFinBloqueo(respuesta) {
  if (!respuesta?.bloqueadoHasta || !respuesta?.horaServidor) return null;
  const duracion = new Date(respuesta.bloqueadoHasta) - new Date(respuesta.horaServidor);
  if (!Number.isFinite(duracion) || duracion <= 0) return null;
  return Date.now() + duracion;
}

function segundosHasta(finBloqueo) {
  return finBloqueo ? Math.max(0, Math.ceil((finBloqueo - Date.now()) / 1000)) : 0;
}

// SCRUM-52: Antes el estado empezaba en 0 y se corregía después del primer
// render. Durante ese instante el formulario creía que el bloqueo ya había
// terminado y mostraba (y anunciaba) "Puedes volver a intentarlo". Ahora los
// segundos se calculan durante el render; el intervalo solo provoca un nuevo
// render cada segundo y se detiene al llegar a cero.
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

// SCRUM-52: Convierte segundos al formato de reloj m:ss (por ejemplo, 299 → "4:59").
// Es más fácil de leer de un vistazo que "4 min 59 s" mientras cambia cada segundo.
export function formatearTiempo(segundos) {
  const total = Math.max(0, Math.floor(segundos));
  const minutos = Math.floor(total / 60);
  const resto = String(total % 60).padStart(2, '0');
  return `${minutos}:${resto}`;
}

// SCRUM-52: Texto del tiempo para lectores de pantalla y para el atributo
// aria-label (por ejemplo, 299 → "4 minutos y 59 segundos").
export function describirTiempo(segundos) {
  const total = Math.max(0, Math.floor(segundos));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  const partes = [];
  if (minutos) partes.push(`${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`);
  if (resto || !minutos) partes.push(`${resto} ${resto === 1 ? 'segundo' : 'segundos'}`);
  return partes.join(' y ');
}

// SCRUM-52: Hora local (formato de Colombia) en la que se podrá volver a intentar,
// por ejemplo "4:25 p. m.". Se calcula con la hora del navegador más la duración
// informada por el servidor, por eso se presenta como aproximada.
export function formatearHora(instante) {
  return new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' }).format(new Date(instante));
}
