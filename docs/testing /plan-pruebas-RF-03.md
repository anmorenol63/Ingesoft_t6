# Plan de pruebas de RF-03

**Requisito:** RF-03 — Bloqueo temporal de acceso por intentos fallidos ([REQ-RF-03](../requirements/REQ-RF-03.md))
**Caso de uso:** CU-03
**Contrato HTTP:** [openapi.yaml](../api/openapi.yaml)
**Entrega:** 2 — Ingeniería de Software I, Equipo 6
**Coordinador de la demostración:** Kevin Alexis Bermúdez Caicedo

## 1. Niveles de prueba

| Nivel | Qué se prueba | Herramienta | Base de datos |
|---|---|---|---|
| Unitaria | Reglas de `EstadoAutenticacion` y `Usuario`, el servicio con repositorios falsos y el controlador con un servicio falso | Jest | No usa |
| Integración | Repositorios contra PostgreSQL, revisando lo que realmente quedó guardado | Jest | `inventario_test` |
| Sistema | Flujo completo desde la interfaz hasta PostgreSQL, criterio por criterio | Navegador (pestaña Network) y pgAdmin | `inventario_dev` |
| Aceptación | CA-01 y CA-03 desde la interfaz, en la demostración | Navegador y pgAdmin | `inventario_dev` |

Todas las pruebas automáticas siguen la estructura Arrange, Act, Assert. Las unitarias usan un reloj fijo (`crearRelojFijo`) para que el resultado no dependa de la hora en que se ejecutan.

## 2. Pruebas automáticas por responsable

| Archivo | Nivel | Responsable | Pruebas | Tarea |
|---|---|---|---|---|
| `backend/tests/unit/estadoAutenticacion.test.js` | Unitaria | Edgar | 8 | TEST-01 |
| `backend/tests/unit/usuario.test.js` | Unitaria | Edgar | 5 | TEST-01 |
| `backend/tests/unit/servicioAutenticacion.test.js` | Unitaria | Edgar | 9 | TEST-02 |
| `backend/tests/unit/controladorAutenticacion.test.js` | Unitaria | Junior | 9 | TEST-04 |
| `backend/tests/unit/configuracion.test.js` | Unitaria | Junior | 4 | BE-01 |
| `backend/tests/integration/repositorios.test.js` | Integración | Kevin | 8 | TEST-03 |
| `backend/tests/integration/app.test.js` | Integración | Junior | 3 | BE-01 |
| **Total** | | | **46** | |

La interfaz (Antonio) se evalúa en las pruebas de sistema y en la demostración.

## 3. Relación entre criterios y pruebas

Los casos de sistema (S1 a S8) se describen en la sección 6.

| Criterio | Unitaria | Integración | Sistema |
|---|---|---|---|
| **CA-01** Bloqueo después de cinco intentos fallidos | `estadoAutenticacion`: el quinto fallo activa el bloqueo por 5 minutos · `servicioAutenticacion`: el quinto fallo devuelve BLOQUEO_ACTIVADO · `controladorAutenticacion`: 423 con BLOQUEO_ACTIVADO | `repositorios`: guarda 5 fallos con la hora de fin · dos intentos simultáneos con 3 fallos terminan en 5 | S2 |
| **CA-02** Duración del bloqueo | `estadoAutenticacion`: deja de estar bloqueado justo a la hora de fin | — | S5, S8 |
| **CA-03** Impedimento de acceso durante el bloqueo | `estadoAutenticacion`: sigue bloqueado un instante antes del fin · `servicioAutenticacion`: bloqueo vigente sin revisar la contraseña · `controladorAutenticacion`: 423 con BLOQUEO_VIGENTE | — | S3, S4 |
| **CA-04** Nuevo intento después del bloqueo | `servicioAutenticacion`: fallo después de un bloqueo terminado | — | S5, S8 |
| **CA-05** Reinicio del contador tras un acceso correcto | `estadoAutenticacion`: registrarExito reinicia a 0 · `servicioAutenticacion`: contraseña correcta reinicia el contador · `controladorAutenticacion`: 200 sin el hash | — | S1, S8 |
| **CA-06** Persistencia del estado de bloqueo | — | `repositorios`: guarda 5 fallos con la hora de fin y la recupera igual | S4 |
| **CA-07** Conservación del tiempo de bloqueo | `estadoAutenticacion`: durante un bloqueo vigente no cambia nada · `servicioAutenticacion`: bloqueo vigente sin guardar nada | — | S3 |
| **CA-08** Nuevo ciclo después de un bloqueo finalizado | `estadoAutenticacion`: el siguiente fallo empieza con 1 · `servicioAutenticacion`: nuevo ciclo (RN-07) | — | S5 |
| **CA-09** Usuario inexistente o inactivo | `servicioAutenticacion`: inexistente e inactivo sin abrir la transacción · `usuario`: estaActivo | `repositorios`: devuelve null si no existe y también devuelve el inactivo | S6 |

Pruebas adicionales, fuera de los criterios:

| Comportamiento | Pruebas |
|---|---|
| La base rechaza `intentos_fallidos = 6` (restricción) | `repositorios`: PostgreSQL rechaza 6 y la fila queda sin cambios |
| Un error de persistencia nunca concede acceso | `servicioAutenticacion`: el error se propaga · `controladorAutenticacion`: 500 ERROR_INTERNO · `repositorios`: ROLLBACK y conexión liberada · Sistema S7 |
| Solicitud mal formada | `controladorAutenticacion`: 400 sin llamar al servicio (4 casos) |
| El hash nunca sale del backend | `usuario`: no aparece en el JSON · `controladorAutenticacion`: la respuesta 200 no lo incluye |
| Hash dañado en la base | `usuario`: lanza ErrorAutenticacion en lugar de contar un fallo |

## 4. Cómo ejecutar las pruebas

### 4.1 Preparar `inventario_test` (solo la primera vez)

1. En pgAdmin: clic derecho en **Databases** → **Create** → **Database** → nombre `inventario_test`.
2. No hace falta crear tablas ni cargar datos: las pruebas de integración ejecutan la migración `database/migrations/001_crear_tablas_autenticacion.sql` al empezar y recargan `database/datos-prueba/001_usuarios_prueba.sql` antes de cada prueba.
3. Por seguridad, las pruebas de integración comprueban que la base conectada sea `inventario_test` antes de tocar las tablas. Nunca se ejecutan sobre `inventario_dev`.

### 4.2 Configurar el backend

```
cd backend
copy .env.example .env
```

En `.env` se escribe la contraseña de PostgreSQL en `BD_CONTRASENA` y se revisa que `BD_NOMBRE_PRUEBAS=inventario_test`. Luego:

```
npm install
```

En Windows con PowerShell se usa `npm.cmd` en lugar de `npm`. El archivo `.env` no se sube al repositorio.

### 4.3 Ejecutar cada grupo

| Comando | Qué ejecuta | Necesita PostgreSQL |
|---|---|---|
| `npm run test:unit` | Pruebas unitarias | No |
| `npm run test:integration` | Pruebas de integración | Sí (`inventario_test`) |
| `npm test` | Todas | Sí |

## 5. Resultados de las pruebas automáticas

Ejecución del 9 de diciembre de 2026 sobre `main`, en Windows 11, Node.js y PostgreSQL 18:

| Grupo | Resultado |
|---|---|
| Unitarias | 35 de 35 pasan |
| Integración | 11 de 11 pasan |
| **Total** | **46 de 46 pasan** |

Además se comprobó que las pruebas detectan errores reales:

- Al quitar el `FOR UPDATE` del repositorio, la prueba de concurrencia falla (resultado 4 en lugar de 5).
- Al cambiar el `ROLLBACK` por `COMMIT`, falla la prueba del error dentro de la transacción.
- Al quitar del servicio la revisión del bloqueo vigente, falla la prueba de BLOQUEO_VIGENTE.

Defecto encontrado por las pruebas: `configuracion.js` cargaba el `.env` con `process.loadEnvFile`, que dentro de Jest no llega al `process.env` de las pruebas; la contraseña de PostgreSQL quedaba vacía. Se corrigió en SCRUM-85 leyendo el archivo con `util.parseEnv`.

## 6. Pruebas de sistema

### 6.1 Preparación

1. Backend encendido (`npm start` en `backend`) y frontend encendido (`npm run dev` en `frontend`).
2. En pgAdmin, sobre `inventario_dev`, ejecutar `001_usuarios_prueba.sql` y después `002_escenarios_prueba.sql`.
3. Navegador en `http://localhost:5173` con F12 → pestaña **Network** (filtro Fetch/XHR).
4. Consulta de control en pgAdmin, que se ejecuta antes y después de cada caso:

```sql
SELECT u.nombre_usuario, u.activo, e.intentos_fallidos, e.bloqueado_hasta
FROM usuario u JOIN estado_autenticacion e USING (usuario_id)
ORDER BY u.usuario_id;
```

Estado inicial después de `002`: kevin con 4 fallos, junior bloqueado por 5 minutos, edgar con un bloqueo vencido, usuario_prueba inactivo y antonio limpio. El bloqueo de junior dura 5 minutos desde que se ejecuta `002`, así que su caso se hace primero.

### 6.2 Casos y resultados

Ejecutados el 9 de diciembre de 2026 por el equipo.

| Caso | Criterio | Pasos | Esperado | Resultado |
|---|---|---|---|---|
| S1 | CA-05 | antonio con contraseña incorrecta dos veces; luego con la correcta | 401, 401 y 200 «Bienvenido, Antonio»; contador 2 y luego 0 | ✅ |
| S2 | CA-01 | kevin (4 fallos) con contraseña incorrecta | 423 BLOQUEO_ACTIVADO «Acceso bloqueado por 5 minutos»; contador 5 y `bloqueado_hasta` = hora actual + 5 min | ✅ |
| S3 | CA-03, CA-07 | junior (bloqueado) con la contraseña correcta y luego con una incorrecta | 423 BLOQUEO_VIGENTE las dos veces; contador 5 y la misma `bloqueado_hasta` | ✅ |
| S4 | CA-06 | Con kevin bloqueado se reinicia el backend y se intenta con la contraseña correcta | 423 BLOQUEO_VIGENTE; la misma `bloqueado_hasta` | ✅ |
| S5 | CA-02, CA-04, CA-08 | edgar (bloqueo vencido) con contraseña incorrecta | 401 CREDENCIALES_INCORRECTAS (no 423); contador 1 y `bloqueado_hasta` nulo | ✅ |
| S6 | CA-09 | usuario_prueba (inactivo) con su contraseña y un usuario inexistente | 401 «Credenciales incorrectas» en los dos; el estado no cambia | ✅ |
| S7 | Error de persistencia | Se detiene PostgreSQL y antonio intenta con la contraseña correcta | 500 ERROR_INTERNO; no hay acceso | ✅ |
| S8 | CA-02 | Pasada la hora de fin del caso S2, kevin con la contraseña correcta | 200 «Bienvenido, Kevin»; contador 0 y `bloqueado_hasta` nulo | ✅ |

Las capturas de cada caso (pantalla, Network y consulta) están adjuntas en SCRUM-87.

Al terminar se vuelve a ejecutar `001_usuarios_prueba.sql` para dejar la base limpia.

## 7. Guion de la demostración (prueba de aceptación)

Duración aproximada: 5 minutos. Se demuestra el flujo principal (CA-01) y el rechazo (CA-03) con todos los componentes reales.

### 7.1 Roles

| Persona | Qué hace |
|---|---|
| Kevin | Coordina, prepara los datos y muestra la base de datos en pgAdmin |
| Antonio | Opera la interfaz y explica los avisos |
| Junior | Muestra en Network la solicitud y la respuesta, y explica cómo el controlador arma la respuesta |
| Edgar | Explica la regla de negocio que decide el bloqueo |

### 7.2 Antes de empezar (unos minutos antes)

1. PostgreSQL encendido. Backend (`npm start`) y frontend (`npm run dev`) en marcha.
2. En pgAdmin, sobre `inventario_dev`: ejecutar `001_usuarios_prueba.sql` y luego `002_escenarios_prueba.sql`. Kevin queda con 4 fallos.
3. Navegador en `http://localhost:5173`, con F12 → Network → Fetch/XHR abierto.
4. Consulta de control abierta en pgAdmin.

### 7.3 Pasos

| # | Acción | Qué se muestra |
|---|---|---|
| 1 | Kevin ejecuta la consulta de control | kevin con `intentos_fallidos = 4` y `bloqueado_hasta` nulo |
| 2 | Antonio entra con `kevin` y una contraseña incorrecta | Aviso ámbar con 🔒 «Acceso bloqueado por 5 minutos» |
| 3 | Junior abre en Network la fila `login` | Método POST a `/api/autenticacion/login`, cuerpo `{nombreUsuario, credencial}`, estado 423 y respuesta `BLOQUEO_ACTIVADO` |
| 4 | Kevin ejecuta la consulta de control | kevin con 5 y `bloqueado_hasta` = hora del intento + 5 minutos (**CA-01**). Se anota la hora |
| 5 | Antonio entra con `kevin` y la contraseña **correcta** | Aviso ámbar «Bloqueo temporal vigente»: no entra aunque la contraseña sea correcta |
| 6 | Junior muestra Network | Estado 423 y respuesta `BLOQUEO_VIGENTE` |
| 7 | Kevin ejecuta la consulta de control | kevin sigue con 5 y **la misma** `bloqueado_hasta` del paso 4: el intento no cambió nada (**CA-03**, CA-07) |
| 8 | Edgar explica la regla | Con un bloqueo vigente el servicio no revisa la contraseña ni guarda el estado (RN-04, RN-06) |
| 9 | (Si el tiempo alcanza) Antonio entra con `antonio` y su contraseña | Aviso verde «Bienvenido, Antonio»: el sistema sí deja entrar a un usuario sin bloqueo |

### 7.4 Si algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| «No hay conexión con el servidor» | El backend está apagado | `npm start` en `backend` |
| 500 en todos los intentos | PostgreSQL detenido o `.env` sin contraseña | Iniciar el servicio de PostgreSQL o revisar `BD_CONTRASENA` |
| kevin entra con 200 en el paso 2 | No se ejecutó `002` | Ejecutar `002_escenarios_prueba.sql` y repetir desde el paso 1 |

La demostración se ensaya dos veces seguidas desde cero, siguiendo el README, antes de la entrega (TEST-07).
