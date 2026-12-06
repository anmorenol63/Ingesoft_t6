import { useEffect, useState } from 'react';

// SCRUM-49: Archivo nuevo. Reúne la lógica del tiempo de bloqueo que antes estaba
// mezclada dentro de FormularioLogin, para que el formulario solo se ocupe de
// recoger los datos, enviarlos y mostrar la respuesta.

// SCRUM-49: El reloj del navegador puede estar adelantado o atrasado respecto al
// servidor. Por eso no se usa directamente "bloqueadoHasta": se calcula cuánto dura
// el bloqueo según el propio servidor (bloqueadoHasta - horaServidor) y esa
// duración se suma a la hora local. El cálculo es el mismo que ya existía.
export function calcularFinBloqueo(respuesta) {
  if (!respuesta?.bloqueadoHasta || !respuesta?.horaServidor) return null;
  const duracion = new Date(respuesta.bloqueadoHasta) - new Date(respuesta.horaServidor);
  return Date.now() + duracion;
}

// SCRUM-49: Hook que antes era un useEffect dentro del formulario. Recibe la hora
// local en la que termina el bloqueo y devuelve los segundos que faltan,
// actualizándose cada segundo. Con finBloqueo = null no hace nada.
// El nombre empieza por "use" porque React lo exige para reconocer los hooks.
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
