# Sistema de gestión de inventario farmacéutico

Proyecto desarrollado para la asignatura **Ingeniería de Software I** de la **Universidad Nacional de Colombia, sede Bogotá**.

El sistema busca facilitar el control del inventario de productos farmacéuticos mediante el seguimiento de productos, lotes, existencias y fechas de vencimiento.


## Alcance

Las funcionalidades previstas son:

- **Gestión de productos y lotes:** registrar y consultar los productos y sus lotes.
- **Entradas y salidas:** registrar movimientos del inventario y actualizar las cantidades disponibles.
- **Control de vencimientos:** identificar lotes vencidos y próximos a vencer.
- **Alertas de existencias:** identificar productos con cantidades inferiores al mínimo establecido.
- **Bloqueo de lotes:** impedir la salida de unidades de un lote bloqueado.
- **Control de acceso:** autenticar usuarios y aplicar un bloqueo temporal después de cinco intentos fallidos consecutivos.

El proyecto se limita al control del inventario. No incluye ventas, compras, gestión de proveedores, facturación ni contabilidad.


## Estado del proyecto: Entrega 2

En esta entrega se implementó por completo **RF-03 — Bloqueo temporal de acceso por intentos fallidos** (caso de uso **CU-03**), desde la interfaz hasta PostgreSQL.

| Documento | Enlace |
|---|---|
| Requisito RF-03 (reglas RN-01 a RN-08 y criterios CA-01 a CA-09) | [docs/requirements/REQ-RF-03.md](docs/requirements/REQ-RF-03.md) |
| Contrato de la API (OpenAPI) | [docs/api/openapi.yaml](docs/api/openapi.yaml) |
| Plan de pruebas, resultados y guion de la demostración | [docs/testing/plan-pruebas-RF-03.md](docs/testing/plan-pruebas-RF-03.md) |
| Decisión de implementación (arquitectura por capas) | [docs/decisions/ADR-0005-Implementación completa de RF-03.md](<docs/decisions/ADR-0005-Implementación completa de RF-03.md>) |

Comportamiento implementado:

- El quinto intento fallido consecutivo bloquea la cuenta durante cinco minutos.
- Durante el bloqueo se rechaza cualquier intento, incluso con la contraseña correcta, sin extender el bloqueo.
- Al terminar el bloqueo se permite un nuevo intento; si falla, empieza un ciclo nuevo con el contador en uno.
- Un inicio de sesión correcto reinicia el contador.
- El contador y la hora de fin del bloqueo se guardan en PostgreSQL, así que el bloqueo se conserva aunque se reinicie el servidor.
- Un usuario inexistente o inactivo recibe el mismo mensaje que una contraseña incorrecta.

La versión entregada corresponde al tag **`v1.0-delivery-2`**.


## Equipo y responsables

| Integrante | Responsabilidad en RF-03 |
|---|---|
| Antonio José Moreno López | Interfaz (React): pantalla de inicio de sesión, consumo de la API y avisos |
| Junior Andrés Arrieta Tabaco | Presentación: rutas, controlador, validación de la solicitud y respuestas HTTP |
| Edgar Mauricio Montufar Molano | Servicio y dominio: reglas de bloqueo, `EstadoAutenticacion`, `Usuario` y `ServicioAutenticacion` |
| Kevin Alexis Bermúdez Caicedo | Persistencia: PostgreSQL, repositorios y datos de prueba. **Coordinador de la demostración** |


## Tecnologías

| Área | Tecnología |
|---|---|
| Frontend | React 19 + Vite |
| Backend | Node.js (20.12 o superior) + Express 5 |
| Base de datos | PostgreSQL (probado con la versión 18) |
| Pruebas | Jest + Supertest |
| Control de versiones | Git y GitHub |


## Instalación y ejecución

Los comandos se escriben desde la carpeta raíz del repositorio y están pensados para Windows: en PowerShell se usa `npm.cmd` en lugar de `npm`, y en Linux o macOS se usa `cp` en lugar de `copy`.

### 1. Requisitos previos

- Node.js 20.12 o superior.
- PostgreSQL con un usuario que pueda crear tablas (por ejemplo, `postgres`).
- pgAdmin u otra herramienta para ejecutar scripts SQL.

### 2. Crear las bases de datos

Se crean dos bases vacías: **`inventario_dev`**, para usar el sistema, e **`inventario_test`**, para las pruebas de integración. En pgAdmin: clic derecho en **Databases** → **Create** → **Database**.

### 3. Crear las tablas y cargar los datos de prueba

Sobre **`inventario_dev`**, en este orden:

| Script | Qué hace |
|---|---|
| `database/migrations/001_crear_tablas_autenticacion.sql` | Crea las tablas `rol`, `usuario` y `estado_autenticacion` con sus restricciones |
| `database/datos-prueba/001_usuarios_prueba.sql` | Carga dos roles y cinco usuarios activos, sin bloqueo y con el contador en cero. También sirve para reiniciar los datos |
| `database/datos-prueba/002_escenarios_prueba.sql` | Opcional: deja preparados los escenarios de las pruebas de sistema (un usuario con 4 fallos, uno bloqueado, uno con el bloqueo vencido y uno inactivo) |

En `inventario_test` no hace falta ejecutar nada: las pruebas de integración crean las tablas y cargan los datos solas.

Los usuarios de prueba son `kevin`, `antonio`, `junior`, `edgar` y `usuario_prueba`. En el repositorio solo están los hash de sus contraseñas; las contraseñas se comparten por fuera del repositorio.

### 4. Configurar y arrancar el backend

```
cd backend
copy .env.example .env
npm install
```

En `backend/.env` se escribe la contraseña de PostgreSQL en `BD_CONTRASENA`. Las demás variables ya traen los valores por defecto (puerto 3000, `inventario_dev` e `inventario_test`). El archivo `.env` nunca se sube al repositorio.

Para comprobar la conexión con las dos bases:

```
npm run verificar:bd
```

Para arrancar el servidor:

```
npm start
```

Debe aparecer `Servidor escuchando en http://localhost:3000`. `GET http://localhost:3000/api/salud` responde `{ "estado": "activo" }`.

### 5. Configurar y arrancar el frontend

En otra terminal:

```
cd frontend
copy .env.example .env
npm install
npm run dev
```

La aplicación queda en **http://localhost:5173**. `VITE_URL_API` en `frontend/.env` apunta al backend (`http://localhost:3000`).


## Pruebas

Desde la carpeta `backend`:

| Comando | Qué ejecuta | Necesita PostgreSQL |
|---|---|---|
| `npm run test:unit` | Pruebas unitarias de las reglas, el servicio y el controlador | No |
| `npm run test:integration` | Pruebas de los repositorios contra `inventario_test` | Sí |
| `npm test` | Todas las pruebas | Sí |

Resultado en la entrega: **46 de 46 pruebas pasan** (35 unitarias y 11 de integración). Las pruebas de integración comprueban antes de empezar que están conectadas a `inventario_test`, así que nunca modifican `inventario_dev`.

Pruebas exigidas por responsable:

| Responsable | Archivo | Qué demuestra |
|---|---|---|
| Kevin | `backend/tests/integration/repositorios.test.js` | Lo que queda guardado en PostgreSQL, la restricción del contador, la concurrencia y el ROLLBACK |
| Edgar | `backend/tests/unit/estadoAutenticacion.test.js`, `usuario.test.js` y `servicioAutenticacion.test.js` | Las reglas de bloqueo y el servicio con repositorios falsos |
| Junior | `backend/tests/unit/controladorAutenticacion.test.js` | Cómo el controlador arma las respuestas 200, 400, 401, 423 y 500 |
| Antonio | Demostración desde la interfaz | Lo que ve el usuario en el éxito y en el rechazo |

La relación entre criterios y pruebas, las pruebas de sistema y el guion de la demostración están en [docs/testing/plan-pruebas-RF-03.md](docs/testing/plan-pruebas-RF-03.md).


## API de autenticación

`POST /api/autenticacion/login`, con cuerpo JSON `{ "nombreUsuario": "...", "credencial": "..." }`.

| Estado HTTP | `codigo` | Cuándo |
|---|---|---|
| 200 | `AUTENTICACION_EXITOSA` | Contraseña correcta y sin bloqueo |
| 400 | `SOLICITUD_INVALIDA` | Faltan campos, están vacíos o sobran campos |
| 401 | `CREDENCIALES_INCORRECTAS` | Contraseña incorrecta, usuario inexistente o usuario inactivo |
| 423 | `BLOQUEO_ACTIVADO` | El intento fallido número cinco activa el bloqueo |
| 423 | `BLOQUEO_VIGENTE` | Hay un bloqueo vigente |
| 500 | `ERROR_INTERNO` | Falla técnica; nunca concede acceso |

El detalle completo, con ejemplos, está en [docs/api/openapi.yaml](docs/api/openapi.yaml).


## Organización del repositorio

| Ruta | Contenido |
|---|---|
| `frontend/src/` | Interfaz en React. `autenticacion/` tiene la pantalla de inicio de sesión, el formulario, el aviso y la llamada a la API |
| `backend/src/config/` | Configuración, conexión a PostgreSQL y constantes del bloqueo |
| `backend/src/autenticacion/` | Rutas, controlador, validación, servicio, entidades y repositorios de RF-03 |
| `backend/tests/unit/` | Pruebas unitarias |
| `backend/tests/integration/` | Pruebas de integración |
| `database/migrations/` | Creación de las tablas |
| `database/datos-prueba/` | Usuarios y escenarios de prueba |
| `docs/requirements/` y `docs/req/` | Requisitos y casos de uso |
| `docs/design/` | Diseño arquitectónico, detallado, de interacción y de datos, y la guía visual del login |
| `docs/decisions/` | Registros de decisiones de arquitectura (ADR-0001 a ADR-0005) |
| `docs/api/` | Contrato OpenAPI |
| `docs/testing/` | Plan de pruebas y resultados |
| `rfc_template.md` | Plantilla para propuestas de cambios |


## Convenciones de nombres

| Elemento | Convención | Ejemplo |
|---|---|---|
| Variables, parámetros, funciones y métodos | `camelCase` | `registrarFallo` |
| Carpetas | `kebab-case` | `datos-prueba` |
| Archivos de código | `camelCase` | `servicioAutenticacion.js` |
| Clases y componentes de React | `PascalCase` | `FormularioLogin` |
| Tablas y columnas | `snake_case` | `intentos_fallidos` |
| Constantes del sistema | `UPPER_SNAKE_CASE` | `MAX_INTENTOS_FALLIDOS` |

Los documentos académicos conservan los nombres establecidos para sus entregas. También se respetan los nombres especiales de las herramientas, como `package.json` y `README.md`.


## Declaración de uso de inteligencia artificial

Durante la Entrega 2 el equipo usó **Claude** (Anthropic) como asistente. Lo usamos para:

- Organizar la planificación de las tareas de Jira y el orden de trabajo.
- Proponer borradores de código, pruebas y documentos a partir de nuestros requisitos, ADR y contratos.
- Revisar la coherencia entre el código, el OpenAPI y la documentación.
- Ayudarnos a diagnosticar errores durante las pruebas (por ejemplo, la carga del `.env` dentro de Jest y las rutas demasiado largas en Windows).

Todas las decisiones de diseño (ADR-0003 a ADR-0005), los requisitos y los criterios de aceptación son del equipo. Cada integrante revisó, ajustó y subió el código de su capa, ejecutó las pruebas en su computador y revisó el trabajo de su pareja mediante pull requests antes de integrarlo. Las pruebas de sistema se ejecutaron y verificaron manualmente desde la interfaz y la base de datos. El equipo es responsable del contenido entregado y puede explicarlo en la defensa.


## Uso académico

Este proyecto se desarrolla con fines educativos como parte de la asignatura Ingeniería de Software I. Su propósito es aplicar los conocimientos de requisitos, diseño, construcción y pruebas de software.

Esta declaración describe la finalidad académica del proyecto y no constituye una licencia de software.
