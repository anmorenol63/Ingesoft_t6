# Guía visual del inicio de sesión (RF-03)

Esta guía define cómo se ve la pantalla de inicio de sesión de RF-03. Mantiene la línea visual del primer incremento (tonos verdes de farmacia, tarjeta blanca sobre una fotografía y tipografía limpia), pero el frontend se construye desde cero, sin reutilizar el código anterior.

Los valores de esta guía están en `frontend/src/shared/estilos.css` como variables CSS, para que el código y la documentación usen los mismos datos.

## 1. Distribución

| Elemento | Escritorio (700 px o más) | Celular (menos de 700 px) |
|---|---|---|
| Composición | Dos columnas: a la izquierda la fotografía con el mensaje de la marca y a la derecha la tarjeta del formulario | Una sola columna: el mensaje arriba y la tarjeta debajo |
| Fotografía | `frontend/public/imagenes/fondoFarmacia.jpg`, cubierta por un degradado verde oscuro para que el texto blanco se lea | Igual, con menos altura |
| Tarjeta | Ancho máximo de 460 px, centrada en su columna | Ocupa el ancho disponible con un margen lateral |

La columna izquierda incluye:

- El emblema (`frontend/public/imagenes/emblemaPharmasyst.png`) dentro de una pastilla blanca, junto al nombre «Pharmasyst» y el texto «Inventario farmacéutico».
- Un titular en Instrument Serif, por ejemplo «El cuidado empieza con el control.».
- Una línea pequeña con «Ingeniería de Software I · Universidad Nacional de Colombia».

## 2. Colores

| Uso | Variable CSS | Valor |
|---|---|---|
| Botón principal y enlaces | `--color-primario` | `#086a63` |
| Botón al pasar el mouse | `--color-primario-oscuro` | `#07564f` |
| Inicio del degradado del botón | `--color-primario-claro` | `#08776b` |
| Texto principal | `--color-texto` | `#183e3b` |
| Texto secundario | `--color-texto-secundario` | `#647873` |
| Fondo de la página | `--color-fondo` | `#f5f8f6` |
| Fondo de la tarjeta | `--color-tarjeta` | `#ffffff` |
| Borde de los campos | `--color-borde` | `#ccdad2` |
| Fondo de los campos | `--color-campo` | `#fbfdfa` |
| Borde del campo enfocado | `--color-foco` | `#297e6d` |
| Halo del campo enfocado | `--color-foco-halo` | `#83b7a3` |
| Separadores | `--color-separador` | `#e3ebe5` |
| Degradado sobre la fotografía | — | `rgba(7, 45, 40, 0.78)` hacia transparente |

## 3. Tipografía

Las dos fuentes se cargan desde Google Fonts en `frontend/index.html`.

| Uso | Fuente | Tamaño y peso |
|---|---|---|
| Texto general, campos y botones | DM Sans (`--fuente-texto`) | 15–16 px, peso 400 a 600 |
| Título de la tarjeta («Iniciar sesión») | DM Sans | 27 px, peso 700 |
| Nombre «Pharmasyst» | DM Sans | Peso 700, letras un poco juntas (`letter-spacing: -0.02em`) |
| Titular de la columna izquierda | Instrument Serif (`--fuente-titulo`) | 40–48 px en escritorio |
| Textos de apoyo | DM Sans | 13–14 px, color secundario |

## 4. Componentes

**Tarjeta**

- Fondo blanco.
- Esquinas de 24 px (`--radio-tarjeta`).
- Relleno interno de 42 px.
- Sombra amplia y suave (`--sombra-tarjeta`).

**Campos**

- Etiqueta encima del campo («Usuario» y «Contraseña»).
- Esquinas de 9 px (`--radio-campo`).
- Relleno de 14 px arriba y abajo, y de 16 px a los lados.
- Al recibir el foco, el borde cambia a `--color-foco` y aparece un halo de `--color-foco-halo`.
- La contraseña se escribe oculta.

**Botón «Ingresar»**

- Ocupa todo el ancho de la tarjeta, con esquinas de 9 px.
- Fondo con degradado de `--color-primario-claro` a `--color-primario-oscuro`.
- Texto blanco a la izquierda y una flecha → a la derecha.
- Al pasar el mouse sube 1 px y su sombra crece.
- Mientras se espera la respuesta queda deshabilitado y su texto cambia a «Verificando…».

**Separador**

- Una línea de 1 px de `--color-separador` bajo la marca de la tarjeta.

## 5. Avisos según la respuesta

El aviso aparece debajo del botón. Su estilo se elige por el campo `codigo` de la respuesta del backend, nunca por el texto de `mensaje`. El texto que se muestra es el `mensaje` que envía el backend.

| `codigo` | Estilo | Variables | Detalle |
|---|---|---|---|
| `AUTENTICACION_EXITOSA` | Verde | `--aviso-exito-fondo`, `--aviso-exito-texto` | Ícono ✓. La tarjeta muestra «Bienvenido, {nombre}». No hay página de inicio ni sesión (ADR-0005). |
| `CREDENCIALES_INCORRECTAS` | Durazno | `--aviso-error-fondo`, `--aviso-error-texto` | Sin ícono. |
| `SOLICITUD_INVALIDA` | Durazno | `--aviso-error-fondo`, `--aviso-error-texto` | Sin ícono. |
| `BLOQUEO_ACTIVADO` | Ámbar | `--aviso-bloqueo-fondo`, `--aviso-bloqueo-texto`, `--aviso-bloqueo-borde` | Candado 🔒 y borde izquierdo de 4 px. |
| `BLOQUEO_VIGENTE` | Ámbar | Las mismas del bloqueo activado | Candado 🔒 y borde izquierdo de 4 px. |
| `ERROR_INTERNO` o sin conexión | Gris verdoso | `--aviso-tecnico-fondo`, `--aviso-tecnico-texto` | Si no hay conexión con el backend, el texto es «No hay conexión con el servidor. Intente nuevamente». |

No se muestra una cuenta regresiva del bloqueo, porque la API no devuelve la hora de finalización.

## 6. Accesibilidad

- Cada campo tiene su etiqueta asociada (`label` con `htmlFor`).
- El aviso usa `role="status"` para que los lectores de pantalla lo anuncien.
- El foco del teclado es visible en los campos y en el botón.
- Las animaciones se desactivan si el sistema tiene activada la opción de reducir el movimiento (`prefers-reduced-motion`).
- El texto sobre la fotografía conserva buen contraste gracias al degradado oscuro.

## 7. Recursos

| Archivo | Uso | Tamaño |
|---|---|---|
| `frontend/public/imagenes/emblemaPharmasyst.png` | Emblema de la marca e ícono de la pestaña | 256 × 256 px, unos 36 KB |
| `frontend/public/imagenes/fondoFarmacia.jpg` | Fotografía de la columna izquierda | 1672 × 941 px, unos 175 KB |

Las dos imágenes vienen del primer incremento y se comprimieron para que la página cargue más rápido: la fotografía pasó de 1,9 MB a unos 175 KB y el emblema de 780 KB a unos 36 KB.
