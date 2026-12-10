# ADR-0005: Implementación completa de RF-03

**Autores:**

- Junior Andrés Arrieta Tabaco
- Edgar Mauricio Montufar Molano
- Kevin Alexis Bermúdez Caicedo
- Antonio José Moreno López

**Fecha:** 2026-12-08

## Estado

**Aceptado**

*Complementa el ADR-0002 (herramientas), el ADR-0003 (persistencia del bloqueo) y el ADR-0004 (estructura y convenciones), sin reemplazarlos.*

## Contexto

En el ADR-0004 decidimos construir un primer incremento de CU-03 mediante Vertical Slice. Ese incremento cubría el quinto intento fallido y el rechazo durante el bloqueo, y dejaba la autenticación exitosa y los demás escenarios para incrementos posteriores.

Para la Entrega 2 debemos implementar el requisito **RF-03** completo, definido en [`docs/requirements/REQ-RF-03.md`](../requirements/REQ-RF-03.md), y demostrarlo de forma integrada desde la interfaz hasta PostgreSQL. Cada responsable debe aportar pruebas de su parte: pruebas de integración de la persistencia contra una base de datos de pruebas, pruebas unitarias de la regla de negocio y pruebas unitarias del controlador.

En clase se explicó una arquitectura del backend en tres capas: **Presentation** (Router/Endpoint y Controller), **Service/Domain** (Service) y **Persistence** (Repository, Model y Entities), con elementos transversales: **Config**, **DTO** y **Schemas**. El controlador importa el servicio y el servicio importa el repositorio, nunca en sentido contrario. También se señalaron los aspectos que deben acordarse entre los componentes: esquemas, DTO, protocolo, manejo de errores y concurrencia.

Antes de implementar, el equipo debía definir cómo se ubican estas capas en la estructura ya aceptada, quién implementa cada parte, qué herramientas se usan para las contraseñas y las pruebas, y cómo se protege el contador de intentos fallidos cuando llegan solicitudes simultáneas.

## Decisión

### 1. Alcance

Implementaremos el alcance completo de RF-03: las reglas RN-01 a RN-08 y los criterios CA-01 a CA-09 de `REQ-RF-03.md`.

Quedan fuera del alcance de esta entrega las sesiones y los tokens después de una autenticación exitosa, el CAPTCHA, el registro de usuarios y las demás funcionalidades del sistema de inventario. El frontend informará el resultado de la autenticación, sin iniciar una sesión.

### 2. Capas dentro de la estructura del ADR-0004

Mantenemos la organización por funcionalidad del ADR-0004. Las capas se distinguen por archivo dentro de `backend/src/autenticacion/`, no por carpetas separadas:

| Capa | Elemento | Archivo | Responsable |
|---|---|---|---|
| Presentation | Router / Endpoint | `rutasAutenticacion.js` | Junior |
| Presentation | Controller | `controladorAutenticacion.js` | Junior |
| Transversal | Schema de la solicitud | `solicitudAutenticacion.js` | Junior |
| Transversal | DTO de la respuesta | `respuestaAutenticacion.js` | Junior |
| Service/Domain | Service | `servicioAutenticacion.js` | Edgar |
| Service/Domain | Entidades con reglas de negocio | `usuario.js`, `estadoAutenticacion.js` | Edgar |
| Service/Domain | Resultado y errores del dominio | `resultadoAutenticacion.js`, `erroresAutenticacion.js` | Edgar |
| Persistence | Repository | `repositorioUsuario.js`, `repositorioEstadoAutenticacion.js` | Kevin |
| Persistence | Model (tablas y conversión entre registros y objetos) | Scripts de `database/migrations/` y funciones de conversión dentro de los repositorios | Kevin |
| Config | Conexión con PostgreSQL y constantes | `backend/src/config/` | Kevin (conexión); `MAX_INTENTOS_FALLIDOS` y `DURACION_BLOQUEO_MINUTOS` los define Edgar |

Las entidades `Usuario` y `EstadoAutenticacion` contienen reglas de negocio (`verificarCredenciales`, `estaActivo`, `registrarFallo`, `registrarExito`, `estaBloqueado`), por eso las implementa Edgar. Kevin implementa las tablas, las consultas SQL, los repositorios y la conversión entre los nombres en `snake_case` de PostgreSQL y los nombres en `camelCase` de JavaScript. Los repositorios no aplican reglas del bloqueo.

En el frontend se mantiene `frontend/src/autenticacion/` (Antonio), como establece el ADR-0004.

### 3. Contrato entre las capas

Los contratos detallados se documentan en la sección 3 del diseño de interacción y datos y, para la comunicación HTTP, en [`docs/api/openapi.yaml`](../api/openapi.yaml). Los acuerdos principales son:

- **Kevin → Edgar:** `RepositorioUsuario.buscarPorNombre(nombre)` devuelve `null` cuando el usuario no existe. `RepositorioEstadoAutenticacion` incorpora `ejecutarEnTransaccion(trabajo)`, además de `buscarEstado(usuarioId)` y `guardarEstado(usuarioId, estado)`. Los errores técnicos se lanzan como errores; nunca se devuelven como resultados válidos.
- **Edgar → Junior:** `ServicioAutenticacion.autenticar(nombreUsuario, credencial)` devuelve un `ResultadoAutenticacion` con `autenticado`, `codigo`, `mensaje` y `usuario`. Los códigos posibles son `AUTENTICACION_EXITOSA`, `CREDENCIALES_INCORRECTAS`, `BLOQUEO_ACTIVADO` y `BLOQUEO_VIGENTE`. Ante un error técnico, el servicio lanza un error y no devuelve ningún resultado.
- **Junior → Antonio:** `POST /api/autenticacion/login`, sin autenticación previa. Toda respuesta incluye `codigo` y `mensaje`. El controlador agrega `SOLICITUD_INVALIDA` cuando faltan datos y `ERROR_INTERNO` cuando el servicio lanza un error técnico. La correspondencia con los códigos HTTP es:

| `codigo` | HTTP |
|---|---|
| `AUTENTICACION_EXITOSA` | 200 |
| `SOLICITUD_INVALIDA` | 400 |
| `CREDENCIALES_INCORRECTAS` | 401 |
| `BLOQUEO_ACTIVADO` | 423 |
| `BLOQUEO_VIGENTE` | 423 |
| `ERROR_INTERNO` | 500 |

El frontend identifica el resultado por `codigo`, no por el texto de `mensaje`.

### 4. Usuarios inexistentes o inactivos

Si el usuario no existe o está inactivo, el servicio devuelve el mismo resultado que con credenciales incorrectas (`CREDENCIALES_INCORRECTAS`, «Credenciales incorrectas»), sin incrementar el contador ni modificar el estado de autenticación (RN-08). Para consultar si un usuario está activo, la entidad `Usuario` incorpora la operación `estaActivo()`.

### 5. Contraseñas

Complementa el ADR-0002. Las contraseñas se almacenan como hash **bcrypt**, nunca en texto plano. Utilizaremos el paquete **`bcryptjs`**, con un factor de costo de 10, tanto para generar los hashes de los datos de prueba (Kevin) como para verificar las credenciales en `Usuario.verificarCredenciales` (Edgar). Ambos usarán el mismo paquete y la misma versión, declarados en `backend/package.json`.

### 6. Control de concurrencia

Complementa el ADR-0003. Para evitar que dos solicitudes simultáneas del mismo usuario lean el mismo contador y una de ellas pierda su fallo, la lectura y la actualización del estado de autenticación se ejecutarán dentro de **una misma transacción** de PostgreSQL, bloqueando la fila con `SELECT … FOR UPDATE`.

- `RepositorioEstadoAutenticacion.ejecutarEnTransaccion(trabajo)` obtiene una conexión, inicia la transacción, entrega a `trabajo` un repositorio que opera sobre esa conexión y, al finalizar, confirma la transacción. Si ocurre cualquier error, la revierte. La conexión se libera en todos los casos.
- Dentro de la transacción, `buscarEstado` bloquea la fila con `SELECT … FOR UPDATE` y `guardarEstado` la actualiza.
- `ServicioAutenticacion` ejecuta dentro de `trabajo` todo el proceso que depende del estado: consultar el estado, comprobar el bloqueo, verificar las credenciales, registrar el fallo o el éxito y guardar.
- Cuando existe un bloqueo vigente, la transacción se confirma sin modificar la fila.
- La búsqueda del usuario (`buscarPorNombre`) se realiza fuera de la transacción, porque RF-03 no modifica los datos del usuario.
- `guardarEstado` solo se utiliza dentro de `ejecutarEnTransaccion`.

### 7. Pruebas

Las pruebas automáticas se ubican en `backend/tests/unit/` y `backend/tests/integration/`, y se describen siguiendo Arrange, Act y Assert. Las pruebas de sistema se ejecutan manualmente desde la interfaz y quedan registradas en `docs/testing/plan-pruebas-RF-03.md`; por eso no se creó la carpeta `tests/e2e/` prevista en el ADR-0004.

Mantendremos dos bases de datos PostgreSQL independientes: `inventario_dev` para el desarrollo e `inventario_test` para las pruebas. Las pruebas de persistencia se ejecutan contra `inventario_test` y verifican el estado almacenado.

Para que las pruebas de las reglas sean deterministas, `ServicioAutenticacion` recibe al crearse un reloj que proporciona la hora actual. En el sistema se usa la hora del servidor y en las pruebas, una hora fija. La firma de `autenticar` no cambia.

### 8. Scripts SQL

Complementa las convenciones del ADR-0004. Los scripts de `database/migrations/` se nombran con un número de tres dígitos que indica su orden de ejecución, seguido de una descripción en `snake_case`. El primero será `001_crear_tablas_autenticacion.sql`. Los scripts se ejecutan manualmente en ese orden; no se adopta una herramienta automática de migraciones.

## Alternativas consideradas

### Alternativa 1 — Carpetas separadas por capa

Consistía en crear dentro de `backend/src/` carpetas como `presentacion/`, `dominio/` y `persistencia/`, para que cada integrante trabajara en una carpeta propia.

Decidimos no adoptarla para conservar la estructura del ADR-0004, ya aceptada y conocida por el equipo. La separación de capas se mantiene mediante archivos con responsabilidades definidas y mediante la dirección de las importaciones.

### Alternativa 2 — Registrar la concurrencia como limitación conocida

Consistía en no proteger los intentos simultáneos en esta entrega y documentar el riesgo.

Decidimos no adoptarla porque una pérdida de fallos afecta directamente a RN-01: un atacante podría enviar intentos en paralelo para superar el límite de cinco sin activar el bloqueo.

### Alternativa 3 — Excluir a los usuarios inactivos desde el repositorio

Consistía en que `buscarPorNombre` no devolviera los usuarios inactivos.

Decidimos no adoptarla porque decidir quién puede autenticarse es una regla de negocio y, según la distribución de responsabilidades, no debe ubicarse en la capa de persistencia.

## Consecuencias

### Positivas

- Cada integrante tiene archivos y responsabilidades claramente definidos dentro de la estructura existente.
- El frontend y el controlador se comunican mediante códigos estables, sin depender del texto de los mensajes.
- Los intentos simultáneos del mismo usuario no pueden evitar el bloqueo.
- Las reglas de negocio pueden probarse sin servidor ni base de datos, con resultados repetibles.
- Las pruebas de persistencia no afectan los datos de desarrollo.

### Negativas

- El contrato entre persistencia y servicio incorpora una operación nueva, `ejecutarEnTransaccion`, que debe reflejarse en el diagrama de clases y en el de secuencia.
- Los intentos del mismo usuario se procesan uno después de otro mientras la fila está bloqueada, incluida la verificación de la contraseña.
- Si la conexión no se libera correctamente, los siguientes intentos de ese usuario quedarían en espera. La implementación y las pruebas deben cubrir este caso.
- Cada integrante debe configurar dos bases de datos PostgreSQL.
- Como el sistema no ejecuta bcrypt cuando el usuario no existe, el tiempo de respuesta puede variar ligeramente entre un usuario inexistente y uno existente.
