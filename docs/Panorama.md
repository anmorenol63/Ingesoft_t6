# Panorama de la Entrega 2 — RF-03

**Equipo 6 — Sistema de gestión y control de inventario farmacéutico**
**Material revisado:** documento *Delivery 2 — Final System & Defense*, cuatro fotografías del tablero, plan de 31 tareas de Jira y repositorio de GitHub (versión aprobada el 8 de diciembre).

Etiquetas para no mezclar fuentes:

- **[Profesor-PDF]**: lo que está escrito en el documento de la Entrega 2.
- **[Tablero]**: lo que el profesor escribió y explicó en clase (fotografías).
- **[Repositorio]** / **[Jira]**: lo que ya tienen ustedes.
- **[Propuesta]**: lo que sugiero. Nada se aplica sin la aprobación del equipo.

---

## 0. Resumen en un minuto

El profesor quiere ver **un flujo que funcione de verdad**: el usuario escribe su usuario y contraseña en React, la petición pasa por el backend en capas y llega a PostgreSQL, y el sistema hace lo que dicen los criterios de aceptación. Además, cada integrante debe poder **demostrar con pruebas** que su capa hace lo que debe y **explicar** por qué.

El calendario real:

| Momento | Qué pasa |
|---|---|
| Martes 8 | Decisiones, contratos, estructura del proyecto y base de datos. Edgar ya puede programar las reglas |
| Miércoles 9 | Implementación por capas, con sus pruebas, e integración por parejas |
| Jueves 10, mañana | Prueba del sistema completo, ensayo de la demostración, README, tag y diapositivas |
| **Jueves 10, 17:00** | **Entrega en GitHub y Classroom.** La defensa es ese mismo día, en clase |

El tiempo alcanza si el equipo trabaja **en paralelo** desde el martes. Eso solo es posible si los contratos se cierran primero.

---

## 1. Qué pide el profesor en el documento, explicado

### 1.1 La pregunta central

[Profesor-PDF] La defensa responde una sola pregunta: *¿pueden mostrar que su software se comporta como dice el requisito, y explicar cómo lo saben?*

En RF-03 eso significa: "nuestro sistema bloquea al quinto intento fallido y rechaza los intentos durante el bloqueo, y lo sabemos porque lo vimos en la demostración, lo comprobamos en la base de datos y lo verificamos con estas pruebas".

### 1.2 Elegir el flujo (sección 2.1)

| Lo que pide | Qué significa | En RF-03 |
|---|---|---|
| Un requisito de `docs/requirements/` | El que van a defender | `REQ-RF-03.md` ✅ ya está |
| Criterios Dado/Cuando/Entonces | Que se puedan verificar | CA-01 a CA-08 ✅ |
| Al menos una regla de negocio | Una regla de verdad; "guardar" o "listar" no cuentan | RN-01 a RN-07 ✅ |
| **Dos criterios**: el flujo principal y un rechazo | Lo que mostrarán en vivo | **Por decidir.** Propuesta: **CA-01** (el quinto fallo bloquea) y **CA-03** (rechazo durante el bloqueo) |
| Si el requisito cambió, decir qué y dónde | No reescribir en silencio | ✅ Ya está en los historiales de cambios |

### 1.3 Organizar el equipo (sección 2.2)

Hay que nombrar a los responsables de la interfaz, la lógica y los datos, que ya los tienen (Antonio, Junior/Edgar y Kevin). Falta **la persona que coordina la demostración integrada**: quien junta las piezas, prepara los datos de prueba para la demo y conduce la presentación. Puede tener además su propia capa.

### 1.4 Evidencia por responsable (sección 2.3)

Esta es la parte que más cuenta. Es el mínimo obligatorio para cada uno:

| Responsable | Qué exige el profesor | En RF-03 |
|---|---|---|
| **Kevin** (Persistence) | **Al menos 2 pruebas de integración** contra una **base de datos de prueba** PostgreSQL **separada** de la de desarrollo. Deben revisar lo que quedó guardado, y una debe comprobar una restricción | 1) `guardarEstado` con 5 fallos y una hora de fin, y luego `buscarEstado` devuelve esos mismos valores. 2) Intentar guardar `intentos_fallidos = 6`: PostgreSQL lo rechaza y la fila queda como estaba |
| **Edgar** (Service) | **Al menos 1 prueba unitaria** de la regla de negocio, **sin servidor ni base de datos**. Sugiere un caso principal y uno de rechazo, usando un *stub* (un repositorio de mentira) | 1) Con 4 fallos y contraseña incorrecta, `autenticar` deja el estado en 5 y bloquea. 2) Con un bloqueo vigente, rechaza sin llamar a `verificarCredenciales` |
| **Junior** (Controller) | **Al menos 1 prueba unitaria** de **cómo arma la respuesta**: un éxito y un rechazo que él traduce (código HTTP, código de error o mensaje) | Con un servicio falso que devuelve "bloqueo vigente", el controlador responde 423 y `codigo: BLOQUEO_VIGENTE`. Con éxito, responde 200 |
| **Antonio** (Frontend) | Mostrar cómo empieza la operación y qué ve el usuario en el éxito y en el rechazo. **Se evalúa en la demostración**, no con pruebas escritas | Formulario → "Acceso bloqueado por 5 minutos" / "Bloqueo temporal vigente" / "Autenticación exitosa" |

Además, **cada prueba se explica con AAA** (ver sección 8), y **no se exige un porcentaje de cobertura**. Lo que cuenta es que cada prueba verifique algo concreto y que sepan explicar por qué su *assert* lo demuestra.

### 1.5 Documentación de la interfaz (sección 2.4)

Como el frontend consume una API, deben entregar **una colección de Postman o un archivo OpenAPI** (uno de los dos) en el repositorio, por ejemplo en `docs/api/`. Debe incluir: método, ruta, campos de entrada con su tipo y si son obligatorios, autenticación si aplica, y **ejemplos de éxito y de rechazo**. Se parte del contrato de la Entrega 1 (la sección 3 del diseño de interacción) y no puede contener contraseñas reales. **Antonio verifica que esa documentación le alcanza para consumir la API.**

[Propuesta] Usar OpenAPI (`docs/api/openapi.yaml`). Es texto, se versiona bien en Git y además es justamente el "Schemas/DTO" del tablero (ver sección 2.2).

### 1.6 Demostración integrada (sección 2.5)

- Se ejecutan **los dos criterios elegidos desde la interfaz**, con los **componentes reales** y datos de prueba. Un backend simulado **no cuenta**.
- Se muestra la petición y la respuesta en la pestaña **Network** del navegador: método, URL, código y cuerpo.
- Si el flujo cambia datos, hay que **verificarlo** consultando la base de datos. Si el rechazo debe impedir un cambio, hay que demostrar que **el estado anterior se conservó**. Por eso se recomienda CA-03: se consulta `estado_autenticacion` antes y después del intento rechazado y se ve que no cambió.
- Puede ser manual o automatizada, pero **cualquiera debe poder reproducirla** con las instrucciones del README.

### 1.7 Presentación (sección 2.6)

Diapositivas con: el equipo y el aporte de cada uno; el requisito y los dos criterios; un **diagrama simple del flujo** y de los componentes por los que pasa; y los resultados de la demo y de las pruebas, **con enlaces** al requisito, al código y a la evidencia en el repositorio. Son 15 minutos en total: 2 de diseño, 4 de demo, 3 de pruebas y 6 de preguntas individuales.

### 1.8 Reglas de juego (sección 3)

- **"Cited means delivered":** todo enlace debe abrir algo que exista. (Ya lo dejamos limpio.)
- **Parcial o simulado:** si algo no funciona, se dice. "Small is fine; fake is not."
- **Docker es opcional.**
- **IA permitida, pero declarada en el README.** Cada integrante debe poder explicar **cualquier archivo del flujo**, no solo el suyo.
- **Preguntas individuales:** el profesor elige a quién le pregunta. Cada uno explica su aporte y una decisión, una prueba o un resultado.

### 1.9 Entregables (sección 4)

1. El repositorio con un **tag** (por ejemplo `v1.0-delivery-2`).
2. Un README con los pasos para preparar los datos, arrancar el sistema y correr las pruebas; enlaces al requisito y a la API; y la declaración de IA.
3. La documentación de la API en el repositorio.
4. Las pruebas de cada responsable, en el repositorio.
5. Las diapositivas, subidas también a Classroom con la URL del repositorio y el tag.

**Calificación:** trazabilidad 20 %, comportamiento integrado **35 %**, pruebas y documentación 25 % y defensa individual 20 %.

---

## 2. Qué explicó el profesor en el tablero

### 2.1 Foto 1 — Arquitectura en capas

Lo que dibujó:

```
 Usuario ──HTTP Request──▶ ┌──────────── Logic ─────────────────────────────────┐
         ◀─HTTP Response── │ Presentation     │ Service/Domain │ Persistence      │
  Path                     │  Router          │                │                  │
  1xx 2xx 3xx 4xx 5xx      │   └ Endpoint     │                │  Model           │
                           │  Controller ─import─▶ Service ─import─▶ Repository   │
                           │                  │                │  Entities        │
                           ├────────────────────────────────────────────────────┤
                           │        Config          DTO          Schemas          │
                           └────────────────────────────────────────────────────┘
```

Qué significa cada pieza, con RF-03:

| Pieza | Qué es | En RF-03 | Quién |
|---|---|---|---|
| **Router / Endpoint** | La "dirección" en el servidor. Dice "las peticiones `POST /api/autenticacion/login` van a tal función" | `rutasAutenticacion.js` | Junior |
| **Controller** | Recibe la petición HTTP, saca los datos, llama al servicio y convierte el resultado en una respuesta HTTP (código y JSON). **No decide reglas** | `controladorAutenticacion.js` | Junior |
| **Service** | Donde viven las **reglas de negocio**: el bloqueo, el contador, el orden de las verificaciones | `servicioAutenticacion.js` (`autenticar`) | Edgar |
| **Repository** | Habla con la base de datos: consultas y guardados. **No decide reglas** | `repositorioUsuario.js`, `repositorioEstadoAutenticacion.js` | Kevin |
| **Model** | La forma de los datos tal como están en la base de datos (tablas y columnas en `snake_case`) | Tablas `usuario`, `estado_autenticacion` y su conversión a objetos | Kevin |
| **Entities** | Los objetos que representan las cosas del sistema | `Usuario`, `EstadoAutenticacion` | Ver la decisión D3 |
| **Config** | Configuración: conexión a la base de datos, puerto, constantes | `MAX_INTENTOS_FALLIDOS = 5`, `DURACION_BLOQUEO_MINUTOS = 5`, `.env` | Compartido (Kevin la conexión) |
| **DTO** | *Data Transfer Object*: la forma exacta de los datos que viajan entre capas o por HTTP | `{ nombreUsuario, credencial }` de entrada; `{ autenticado, codigo, mensaje, usuario }` de salida, **sin** `credencialHash` | Junior (HTTP) y Edgar (resultado del servicio) |
| **Schemas** | Las reglas de validación de esos datos: "nombreUsuario es texto y es obligatorio" | El esquema de la petición en el OpenAPI y la validación en el controlador | Junior |

**Las flechas "import"** indican **quién conoce a quién**: el controlador importa el servicio y el servicio importa el repositorio, **nunca al revés**. Por eso el controlador no puede consultar la base de datos directamente. Esa misma dirección es la de los contratos: Kevin → Edgar → Junior → Antonio.

**Los códigos 1xx a 5xx** son las familias de códigos HTTP: 2xx éxito, 4xx error del cliente (datos malos, sin permiso, bloqueado) y 5xx error del servidor (por ejemplo, PostgreSQL caído). Junior decide cuál corresponde a cada resultado del servicio.

**Config, DTO y Schemas** van abajo, a lo ancho de todo el dibujo, porque **los usan todas las capas**: son transversales.

### 2.2 Foto 2 — Cómo se conectan las partes y qué hay que acordar

Lo que dibujó: FE → BE → DB con "Ping / Pong", tres pasos numerados (**1. View → Ping, 2. Connect, 3. Use**) y, a la derecha, bajo el título **"Semantic"**: Schemas, DTO, Protocols (REST/gRPC), Error Management y Concurrency.

**Los tres pasos** son el orden para integrar sin perder tiempo:

1. **View → Ping:** antes de programar el login, comprobar que el frontend **ve** al backend. Por ejemplo, React llama a `GET /api/salud` y el backend responde "pong". Si eso falla, el problema es de configuración (puerto, CORS, URL) y no de la lógica.
2. **Connect:** comprobar que el backend **se conecta** a PostgreSQL, por ejemplo con un `SELECT 1`.
3. **Use:** solo entonces se usa todo de verdad: el login consulta y guarda el estado.

Esto es lo que en el ADR-0004 llamaron "Walking Skeleton": un esqueleto que camina de punta a punta antes de tener carne. No contradice nada de lo decidido; es el primer paso técnico.

**"Semantic"** es la lista de cosas que dos partes deben acordar para entenderse, es decir, **el contenido de un contrato**:

| Concepto | Pregunta que responde | En RF-03 |
|---|---|---|
| Schemas | ¿Qué forma y qué validaciones tienen los datos? | OpenAPI: campos, tipos y obligatorios |
| DTO | ¿Qué objeto exacto viaja? | Petición y respuesta del login |
| Protocols (REST/gRPC) | ¿Por qué medio se hablan? | REST sobre HTTP con JSON |
| Error Management | ¿Qué pasa cuando algo falla y cómo se informa? | 400, 401, 423, 500 con `codigo`; el repositorio lanza un error y el servicio no concede acceso |
| **Concurrency** | ¿Qué pasa si dos peticiones llegan al mismo tiempo? | **Pregunta abierta en su diseño:** dos intentos simultáneos del mismo usuario podrían contar como uno solo. Hay que decidir (D12) |

### 2.3 Foto 3 — Niveles de pruebas

Lo que dibujó: del lado **Dev**, de abajo hacia arriba, ① **Unit Testing**, ② **Integration** y ③ **System**. Del lado **User**, ④ **Acceptance Testing**. Una flecha vertical de "−" a "+", y una curva de *Unit Testing* hacia *Acceptance* con la palabra **"Support"**. Debajo dice "Responsibilities". A la derecha, las propiedades de una prueba unitaria: **Isolation, Determinism, Automation, Speed, Repeat**.

Lo que significa:

- Los niveles 1 a 3 son **responsabilidad del desarrollador** (Dev); el 4 es **desde el punto de vista del usuario**.
- La flecha "−/+" indica que, al subir, cada prueba **cubre más del sistema** pero es **más lenta, más costosa y más difícil de diagnosticar**. Por eso hay muchas unitarias y pocas de sistema.
- "Support": las pruebas unitarias **sostienen** a las de aceptación. Si cada pieza está probada, la prueba de aceptación tiene muchas más posibilidades de pasar.
- Las propiedades de una buena prueba unitaria (sección 8.3) se aplican directamente a la prueba de Edgar.

### 2.4 Foto 4 — AAA

**Arrange** (preparar: valores iniciales y construir objetos), **Act** (ejecutar), **Assert** (validar). El ejemplo `3 + 2 = 5`: Arrange `a = 3, b = 2`; Act `r = sumar(a, b)`; Assert `r === 5`. La flecha de Assert hacia "Build object" recuerda que **lo que se valida se compara con lo que se preparó**.

---

## 3. Cómo encaja todo

| Tablero | Documento del profesor | Su proyecto |
|---|---|---|
| Capas Presentation / Service / Persistence | Responsables de interfaz, lógica y datos (2.2); evidencia por capa (2.3) | Junior, Edgar y Kevin, con Antonio en el frontend |
| Imports controller → service → repository | Contrato de interfaz de la Entrega 1 | Contratos Kevin → Edgar → Junior → Antonio |
| "Semantic": Schemas, DTO, errores | Documentación de la API con ejemplos de éxito y rechazo (2.4) | `docs/api/openapi.yaml` |
| Ping → Connect → Use | Demostración con componentes reales (2.5) | Esqueleto primero, después el login real |
| Pirámide de pruebas | Pruebas mínimas por responsable (2.3) | Unitarias (Edgar, Junior), integración (Kevin), sistema y aceptación (demo) |
| AAA | "Explain your tests with the AAA pattern" | Cada prueba escrita y explicada así |

---

## 4. El orden correcto de trabajo

### 4.1 La idea de fondo: el contrato primero

La respuesta a "¿primero documentamos o primero programamos?" es: **ninguna de las dos por completo**. Se documenta **lo que permite a otros trabajar sin esperar** (los contratos), luego se programa **en paralelo**, y cada uno **prueba mientras programa**.

Una analogía: cuatro personas construyen una casa. Antes de empezar acuerdan dónde van los tubos y los cables entre una pared y otra (el contrato). Con eso, cada uno construye su parte al mismo tiempo, y cada uno revisa que su pared esté recta antes de entregarla (pruebas unitarias). Después se juntan las paredes de dos en dos para ver que los tubos coincidan (integración), y al final se recorre la casa entera (sistema y aceptación).

Si se programa sin contrato, Kevin puede devolver `null` cuando no encuentra al usuario mientras Edgar espera un error, y nadie lo descubre hasta integrar, el miércoles por la noche.

### 4.2 Las etapas

| Etapa | Qué se hace | Por qué en este orden | Resultado que debe quedar |
|---|---|---|---|
| **0. Decisiones** (martes, 45 min con todo el equipo) | Cerrar D1 a D12 | Los contratos dependen de ellas | Decisiones escritas en el ADR-0005 y en `REQ-RF-03.md` (PA cerradas) |
| **1. Contratos** (martes, hasta el mediodía) | Contrato del repositorio (Kevin), contrato del servicio (Edgar), OpenAPI (Junior, validado por Antonio) y ADR-0005 | Es lo que permite trabajar en paralelo sin incompatibilidades | Documentos aprobados en `main` |
| **2. Esqueleto + Ping** (martes, tarde) | Carpetas, `package.json`, Express con `GET /api/salud` y React llamándolo | Paso "View → Ping" del tablero: detecta problemas de configuración antes de que haya lógica | `npm start` funciona en ambos lados y el navegador muestra "pong" |
| **3. Base de datos** (martes, en paralelo con la 2) | Script SQL de tablas y restricciones, base `inventario_dev` y `inventario_test`, datos de prueba | "Connect" del tablero; además, Kevin la necesita para sus pruebas | Las tablas existen en ambas bases y `SELECT 1` responde desde el backend |
| **4. Implementación con pruebas** (martes tarde a miércoles) | Cada uno implementa **su** capa **contra el contrato**, con dobles de prueba de la capa vecina, y escribe sus pruebas **mientras programa** | No hay que esperar al otro: el contrato dice qué devolverá | Cada capa con sus pruebas pasando |
| **5. Integración por parejas** (miércoles) | Repositorio + servicio (Kevin y Edgar), servicio + controlador (Edgar y Junior), controlador + frontend (Junior y Antonio) | "Use" del tablero. Se integra de abajo hacia arriba para que, si algo falla, se sepa entre qué dos piezas está | Cada par funcionando con componentes reales |
| **6. Sistema y aceptación** (jueves, mañana) | Recorrido completo de todos los criterios y ensayo de la demostración (CA-01 y CA-03 desde la interfaz, revisando la base de datos) | Es lo que se evalúa en el 35 % | Lista de criterios verificados y guion de la demo |
| **7. Entrega** (jueves, antes de las 17:00) | README final, tag y diapositivas | Va al final porque describe lo que ya existe | Tag `v1.0-delivery-2` y Classroom |

### 4.3 Respuestas directas a tus preguntas

- **¿Cuándo se hacen las pruebas?** Durante el desarrollo, **no al final**. La prueba de una función se escribe junto con la función: o justo antes, para saber qué debe hacer, o justo después, para comprobarlo. **Nadie pasa su tarea a revisión sin que sus pruebas pasen.**
- **¿Cuándo se preparan las carpetas?** En la etapa 2, **una sola vez y en una sola rama**, antes de que cada uno programe. Si cuatro personas crean el `package.json` del backend por su cuenta, al juntar las ramas hay conflictos.
- **¿Cuándo se crea la base de datos?** En la etapa 3, el martes. El script de tablas sale directo del modelo de datos que ya está aprobado.
- **¿Cuándo se integran las partes?** Por parejas, el miércoles, tan pronto como las dos capas de un par estén listas. No se espera a tener las cuatro.
- **¿Cómo sé que una capa está lista para que otro la use?** Cuando cumple **las tres condiciones**: (1) implementa **exactamente** las firmas del contrato, (2) sus pruebas pasan y (3) su *pull request* fue **aprobado por quien la va a consumir** y está en `main`. En Jira, eso es "Done".

### 4.4 Cómo trabaja alguien cuya capa vecina todavía no existe

Con un **doble de prueba**: una versión falsa y mínima de la capa vecina, que respeta el contrato y devuelve respuestas fijas.

- Edgar no espera los repositorios de Kevin: en sus pruebas crea un `repositorioEstadoFalso` que devuelve `{ intentosFallidos: 4, bloqueadoHasta: null }`.
- Junior no espera el servicio de Edgar: en su prueba usa un servicio falso que devuelve `{ autenticado: false, codigo: 'BLOQUEO_VIGENTE' }`.
- Antonio puede maquetar los mensajes con respuestas de ejemplo del OpenAPI.

**Advertencia del profesor:** esos dobles sirven para **pruebas unitarias**. En la **demostración** todo debe ser real; si un doble reemplaza una capa en la demo, ese criterio se califica como parcial.

---

## 5. Organización de GitHub

### 5.1 Lo que ya existe

[Repositorio] Hoy solo hay documentación. El ADR-0004 propuso esta estructura:

```
backend/src/{app.js, server.js, config/, autenticacion/}
backend/tests/{unit/, integration/}
frontend/src/{autenticacion/, shared/}, frontend/tests/
database/{migrations/, datos-prueba/}
tests/e2e/
```

con todo el backend de autenticación **en una sola carpeta** `autenticacion/`.

### 5.2 Lo que propongo cambiar y por qué

[Propuesta] Conservar todo lo del ADR-0004 (nombres de archivos, `config/`, `database/`, `tests/`, convenciones) y cambiar **solo una cosa**: dentro de `backend/src/`, separar por capas como en el tablero.

**Qué problema resuelve:** con una sola carpeta `autenticacion/`, los cuatro integrantes editan la misma carpeta y la arquitectura del profesor no se ve en el código. Con carpetas por capa, **cada integrante es dueño de una carpeta**: menos conflictos en Git, y en la defensa se puede señalar "esta es la capa de Persistence".

```
Ingesoft_t6/
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                       Express y registro de rutas (Junior)
│   │   ├── server.js                    Inicio del servidor (Junior)
│   │   ├── config/                      Conexión a la BD, variables y constantes (Kevin/compartido)
│   │   ├── presentacion/                ── Presentation (Junior)
│   │   │   ├── rutas/rutasAutenticacion.js
│   │   │   └── controladores/controladorAutenticacion.js
│   │   ├── dominio/                     ── Service/Domain (Edgar)
│   │   │   ├── servicios/servicioAutenticacion.js
│   │   │   ├── entidades/estadoAutenticacion.js, usuario.js   (ver D3)
│   │   │   └── resultadoAutenticacion.js, errores.js
│   │   ├── persistencia/                ── Persistence (Kevin)
│   │   │   ├── repositorios/repositorioUsuario.js, repositorioEstadoAutenticacion.js
│   │   │   └── modelos/                 Conversión fila ↔ objeto (snake_case ↔ camelCase)
│   │   ├── dto/                         Petición y respuesta HTTP (Junior)
│   │   └── schemas/                     Validación de la petición (Junior)
│   └── tests/
│       ├── unit/                        Edgar (servicio y entidades) y Junior (controlador)
│       └── integration/                 Kevin (repositorios contra inventario_test)
├── frontend/
│   ├── package.json, .env.example
│   └── src/autenticacion/formularioLogin.jsx, apiAutenticacion.js   (Antonio)
├── database/
│   ├── migrations/001_crear_tablas_autenticacion.sql   (Kevin)
│   └── datos-prueba/001_usuarios_prueba.sql            (Kevin)
└── docs/
    ├── api/openapi.yaml                 (Junior escribe, Antonio valida)
    ├── testing/plan-pruebas-RF-03.md    (todos aportan su parte)
    └── … (requirements, req, design, decisions: lo que ya existe)
```

Este cambio se registra en un **ADR-0005** que reemplaza **solo** la parte de estructura del ADR-0004, sin editarlo. Así se respeta el historial, como pide el profesor.

### 5.3 Cómo trabajar con Git

Lo mínimo que necesitan, sin complicarse:

1. **`main` siempre funciona.** Nadie hace commits directamente en `main`.
2. **Una rama por tarea de Jira**, creada desde `main` actualizado, con la clave de Jira en el nombre (ver 6.2).
3. **Commits pequeños y frecuentes**, cada uno con la clave de Jira y un mensaje que diga qué hace.
4. **Pull request (PR)** cuando la tarea está lista: las pruebas pasan y se cumplen los criterios de la tarea.
5. **Revisión por quien consume tu capa** (ver 7.3). Esa persona aprueba o pide cambios.
6. **Merge a `main`** después de la aprobación. Luego cada uno actualiza su rama con `git pull origin main` para traer lo de los demás.

Por qué así: el PR es el momento en que **otra persona verifica** que tu trabajo cumple el contrato. Y como cada PR queda enlazado a su tarea de Jira, el profesor puede seguir la trazabilidad (20 %) desde el requisito hasta el código.

---

## 6. Jira y GitHub conectados

### 6.1 Lo que no sé de su Jira y necesito ver

- **La clave del proyecto**, es decir, el prefijo de las tareas (por ejemplo `SCRUM-12` o `INV-12`). Todo el enlace con GitHub depende de ella.
- **Los estados reales del tablero.** Un proyecto nuevo de Jira trae por defecto **To Do → In Progress → Done**, sin "In Review". Si el suyo no tiene "In Review", recomiendo agregar esa columna (se puede desde la configuración del tablero) o, si no se puede, tratar "In Progress + PR abierto" como revisión.
- **Qué integración usan** ("GitHub for Jira" u otra) y si cambia los estados automáticamente o solo muestra los enlaces.

**Necesito una captura del tablero con sus columnas y una de una tarea cualquiera.** Mientras tanto explico con los cuatro estados que mencionaste.

### 6.2 El enlace: la clave de la tarea en todas partes

La integración relaciona GitHub con Jira **buscando la clave de la tarea** en tres lugares:

| Dónde | Ejemplo (suponiendo la clave `SCRUM` y la tarea DB-06 = `SCRUM-27`) |
|---|---|
| Nombre de la rama | `SCRUM-27-repositorio-estado-autenticacion` |
| Mensaje de commit | `SCRUM-27 Implementa buscarEstado y guardarEstado` |
| Título del pull request | `SCRUM-27 RepositorioEstadoAutenticacion` |

Si la clave aparece, la tarea de Jira muestra en su panel **"Development"** la rama, los commits y el PR. Si no aparece, no queda ningún rastro. **El nombre "DB-06" no lo reconoce Jira**: es un código interno del plan. Recomiendo ponerlo al inicio del título de la tarea en Jira ("DB-06 — Implementar RepositorioEstadoAutenticacion") y usar la **clave real** en Git.

### 6.3 El ciclo de una tarea

| Estado | Cuándo se mueve aquí | Qué pasa en GitHub | Quién la mueve |
|---|---|---|---|
| **To Do** | Al planear el Sprint | Nada todavía | — |
| **In Progress** | Cuando **empiezas a trabajar de verdad** y sus bloqueos ya están resueltos (o trabajas contra el contrato con dobles) | Creas la rama con la clave y haces commits | El responsable |
| **In Review** | Cuando **tú** crees que está terminada: el código está hecho, **tus pruebas pasan** y cumple los criterios de la tarea | Abres el PR y pides revisión | El responsable |
| **Done** | Cuando el revisor **aprueba**, se hace **merge a `main`** y se comprobaron los criterios de aceptación de la tarea | PR aprobado y fusionado | El responsable, después del merge |
| **Vuelve a In Progress** | Si el revisor **pide cambios** | Corriges **en la misma rama**; el PR se actualiza solo | El responsable |

**"Done" no significa "ya escribí el código".** Significa: cumple los criterios de la tarea, sus pruebas pasan, alguien más lo revisó y está en `main`.

### 6.4 Cómo se ve el avance real

- **Cada día**, cada integrante deja un comentario breve en su tarea activa (qué hizo, qué sigue, si está bloqueado) y revisa que el estado sea el correcto. Toma dos minutos.
- **El tablero muestra quién hace qué** si cada tarea tiene **un responsable asignado** (campo *Assignee*). Las tareas de dos personas se asignan a quien la conduce y el otro se menciona en la descripción.
- **Dependencias:** se usan los enlaces *is blocked by / blocks* (sección 9.4). Si tu tarea está bloqueada, **igual puedes avanzar** con el contrato y los dobles, pero no la pasas a "Done" hasta que la integración real funcione. Si te bloquea algo que el contrato no resuelve, lo dices en el comentario y mencionas (@) al compañero.

---

## 7. Pruebas desde cero

### 7.1 Los cuatro niveles, con RF-03

| Nivel | Qué verifica | Ejemplo en RF-03 | Quién | Cuándo | Herramienta |
|---|---|---|---|---|---|
| **1. Unitaria** | **Una pieza sola**, sin base de datos ni servidor; lo demás se reemplaza por dobles | `registrarFallo` con 4 fallos devuelve `true` y fija la hora de fin a 5 minutos | Edgar (entidades y servicio), Junior (controlador) | Mientras se programa | Jest |
| **2. Integración** | **Dos piezas reales juntas**, por ejemplo el repositorio con PostgreSQL de verdad | `guardarEstado` y después `buscarEstado` devuelven lo mismo desde `inventario_test` | Kevin (obligatorio); las parejas al integrar | Al terminar cada repositorio y en cada integración por pares | Jest + la librería `pg` |
| **3. Sistema** | **Todo el sistema** funcionando junto, desde el formulario hasta la base de datos | Cinco fallos desde el navegador → mensaje de bloqueo → la fila muestra 5 y la hora de fin | Todo el equipo, conducido por el coordinador | Jueves en la mañana | Manual con un guion, o automatizada |
| **4. Aceptación** | Que se cumple **el requisito como lo entiende el usuario**, criterio por criterio | Se ejecutan CA-01 y CA-03 tal como están escritos | Todo el equipo, en la demostración | Ensayo del jueves y defensa | Guion basado en los criterios |

### 7.2 AAA con una prueba real de RF-03

Prueba unitaria de Edgar, explicada:

- **Arrange:** se crea un `EstadoAutenticacion` con `intentosFallidos = 4` y `bloqueadoHasta = null`, y se fija `ahora = 16:20`.
- **Act:** se llama **una sola vez** a `estado.registrarFallo(ahora)`.
- **Assert:** el resultado es `true`, `intentosFallidos` es 5 y `bloqueadoHasta` es 16:25.

Prueba de integración de Kevin (es el tipo de ejemplo que pone el profesor):

- **Arrange:** en `inventario_test` existe el usuario `auxiliar01` con su estado en 0 fallos.
- **Act:** se intenta guardar un estado con `intentos_fallidos = 6`.
- **Assert:** la operación es rechazada **y** la fila sigue con 0 fallos. Esto último es "el estado persistido".

### 7.3 Las propiedades de una buena prueba unitaria

| Propiedad | Qué significa | Cómo se cumple en RF-03 |
|---|---|---|
| **Isolation** (aislamiento) | No depende de otras piezas ni de otras pruebas | Repositorios falsos y sin base de datos real |
| **Determinism** (determinismo) | Siempre da el mismo resultado | **El reloj se inyecta**: no se usa la hora real, porque con `new Date()` una prueba de "5 minutos" daría resultados distintos según el momento. El diseño ya pasa `ahora` como parámetro a `EstadoAutenticacion`; falta que el servicio reciba un reloj |
| **Automation** (automatización) | Se ejecuta con un comando, sin pasos manuales | `npm test` |
| **Speed** (rapidez) | Tarda milisegundos | Sin red ni base de datos |
| **Repeatability** (repetible) | Se puede correr mil veces en cualquier computador | No deja datos sucios; cada prueba prepara lo suyo |

### 7.4 ¿Quién prueba qué?

- **Cada integrante prueba su propio código antes de abrir el PR.** Es obligatorio, y además es justo lo que el profesor evalúa por responsable.
- **Las pruebas entre capas** las hacen **las dos personas de cada par** durante la integración (tareas INT). El que consume la capa comprueba que recibe lo que dice el contrato.
- **Las pruebas de sistema y aceptación** las conduce el **coordinador**, con todos presentes.

### 7.5 Qué se documenta y cómo se registran los resultados

[Propuesta] Un archivo `docs/testing/plan-pruebas-RF-03.md` con:

1. Una tabla **criterio → prueba → nivel → responsable → archivo de la prueba**. Es la trazabilidad que pide el profesor.
2. Cómo preparar `inventario_test` y cómo correr cada grupo de pruebas.
3. El guion de la demostración, paso a paso.
4. Una tabla de **resultados**: fecha, comando y resultado, más el enlace al commit que se probó.

En Jira, cada PR menciona en su descripción "pruebas: `npm test` → 6 pasan" y la tarea guarda ese registro.

---

## 8. Revisión de las 31 tareas de Jira

### 8.1 Lo que está bien del plan actual

- La división por capas respeta exactamente la distribución del equipo.
- Los criterios de cada tarea **coinciden con la documentación aprobada**. Lo comprobé uno por uno: `buscarPorNombre`, `buscarEstado`, `guardarEstado`, `registrarFallo`, `estaBloqueado`, RN-01 a RN-07, las restricciones de `estado_autenticacion` y que nunca se devuelve `credencialHash`.
- SRV-06 ya contempla el nuevo ciclo, que ahora es RN-07/CA-08.
- La sección 8 del plan ya identificaba bien los asuntos pendientes (contrato HTTP, concurrencia, datos de prueba).

### 8.2 Lo que falta frente a lo que pide el profesor

| Falta | Por qué importa |
|---|---|
| Tareas de **contrato** explícitas | Sin ellas, las relaciones "is blocked by" apuntan a tareas de implementación completas, y nadie puede empezar hasta que el otro termine todo |
| **OpenAPI** en `docs/api/` y su validación por Antonio | Es un entregable obligatorio |
| **Base de datos de prueba separada** | La exige el profesor para las pruebas de Kevin |
| **Prueba unitaria del controlador** | TEST-04 dice "integración Controller y Service", pero el profesor pide una prueba **unitaria** de cómo el controlador arma la respuesta |
| **Ping/Connect** (paso 1 del tablero) | No está en ninguna tarea |
| **Prueba de aceptación y demostración** | No hay una tarea que prepare y ensaye la demo con verificación en la base de datos |
| **Entregables finales:** README, tag, diapositivas, Classroom | No están |
| **Decisiones** y ADR-0005 | No están |

### 8.3 Propuesta: conservar, modificar, agregar y eliminar

**Conservar sin cambios (16):** FE-02, FE-04, BE-02, BE-03, BE-04, SRV-02, SRV-03, SRV-04, SRV-05, SRV-06, SRV-07, DB-03, DB-04, DB-05, DB-06, TEST-01.

**Modificar (9):**

| Tarea | Cambio | Motivo |
|---|---|---|
| FE-01 | Agregar: "La app llama a `GET /api/salud` y muestra la respuesta" | Paso "View → Ping" |
| FE-03 | Agregar: "Usa exactamente el `openapi.yaml`" | Contrato HTTP oficial |
| BE-01 | Ampliar a **"Esqueleto del backend"**: `package.json`, `app.js`, `server.js`, Jest configurado, carpetas de las capas y `GET /api/salud` | Una sola persona crea la base del backend para evitar conflictos. **Junior** es el dueño natural, porque `app.js` registra las rutas. Edgar y Kevin solo agregan archivos en sus carpetas |
| SRV-01 | Redefinir como **"Tipos del dominio"**: `ResultadoAutenticacion` con `codigo`, errores del dominio y reloj inyectable | Crear una carpeta ya está en BE-01. Esto sí es trabajo real de Edgar y lo necesita para sus pruebas |
| DB-02 | Agregar: "Bases `inventario_dev` e `inventario_test` separadas, `.env.example` y comprobación `SELECT 1`" | Exigencia del profesor y paso "Connect" |
| DB-07 | Agregar escenarios: usuario con 4 fallos, usuario con bloqueo vigente, usuario con bloqueo vencido, y un script para reiniciar los datos | Sin esto, la demo de CA-03 o CA-04 obligaría a esperar 5 minutos en vivo |
| TEST-02 | Agregar: "Explicada con AAA; reloj fijo" | Determinismo y AAA |
| TEST-03 | Agregar: "Contra `inventario_test`; al menos 2 pruebas; una de restricción; *assert* sobre el estado guardado" | Texto literal de la exigencia del profesor |
| TEST-04 | Cambiar a **"Prueba unitaria del controlador"**, solo de **Junior**, con servicio falso: un éxito (200) y un rechazo (423) | Es lo que pide el profesor. La integración controlador-servicio real queda en INT-02 |

**Eliminar o fusionar (2):**

| Tarea | Por qué |
|---|---|
| DB-01 | Se fusiona con **DB-02**: preparar la persistencia y configurar la conexión son el mismo trabajo. Kevin no pierde nada: su carpeta la crea BE-01 y la conexión sigue siendo suya |
| INT-04 | Se fusiona con **TEST-05**: "ejecutar el flujo completo" y "pruebas de sistema" son la misma actividad |

**Agregar (10):**

| Nueva | Responsable | Entregable | Hecha cuando… |
|---|---|---|---|
| **DEC-01** Decisiones de la Entrega 2 (D1 a D12) | Equipo; redacta el coordinador | Decisiones registradas | Las 12 decisiones están escritas y aprobadas |
| **DOC-01** ADR-0005: arquitectura por capas, estructura y alcance completo | Equipo; redacta el coordinador | `docs/decisions/ADR-0005-...md` | Aprobado por los 4 y en `main` |
| **CON-01** Contrato del repositorio | **Kevin** (revisa Edgar) | Sección del diseño de interacción con firmas, valores de retorno y errores | Edgar confirma que con eso puede programar |
| **CON-02** Contrato del servicio | **Edgar** (revisa Junior) | `ResultadoAutenticacion` con `codigo`, errores y reloj | Junior confirma |
| **CON-03** Contrato HTTP en OpenAPI | **Junior** (valida Antonio) | `docs/api/openapi.yaml` | Antonio confirma que le alcanza para consumir la API (exigencia literal del profesor) |
| **TEST-06** Plan de pruebas y guion de demostración | Coordinador, con un aporte de cada uno | `docs/testing/plan-pruebas-RF-03.md` | Cada criterio tiene su prueba y su evidencia |
| **TEST-07** Prueba de aceptación: CA-01 y CA-03 desde la interfaz, con *Network* y consulta a la base de datos | Todo el equipo; conduce el coordinador | Demo ensayada y resultados registrados | Pasa dos veces seguidas desde cero, siguiendo el README |
| **ENT-01** README final | Coordinador, con un aporte de cada uno | `README.md` | Otra persona logra levantar el sistema y correr las pruebas solo con el README |
| **ENT-02** Diapositivas | Todo el equipo | Presentación | Tiene los 4 contenidos mínimos y los enlaces funcionan |
| **ENT-03** Tag `v1.0-delivery-2` y entrega en Classroom | Coordinador | Tag y entrega | Hecha antes del jueves a las 17:00 |

**Resultado:** 31 − 2 + 10 = **39 tareas**. No se duplica nada y no se pierde ninguna tarea anterior: las dos eliminadas quedan contenidas en otras.

### 8.4 Dependencias para registrar en Jira

Se registran con **"is blocked by"** en la tarea que espera:

| Tarea | Is blocked by |
|---|---|
| CON-01, CON-02, CON-03, DOC-01 | DEC-01 |
| SRV-02, DB-05, DB-06 | CON-01 |
| BE-03, BE-04, TEST-04 | CON-02 |
| BE-02, FE-03, FE-04 | CON-03 |
| BE-02 | BE-01 |
| FE-02 | FE-01 |
| DB-03 | DB-02 |
| DB-04 | DB-03 |
| DB-05, DB-06, DB-07, TEST-03 | DB-04 |
| TEST-01 | SRV-03, SRV-04, SRV-05, SRV-06 |
| SRV-02 | SRV-01, SRV-03, SRV-04, SRV-05, SRV-06 |
| TEST-02 | SRV-02, SRV-07 |
| INT-01 | SRV-02, DB-05, DB-06 |
| INT-02 | INT-01, BE-04 |
| INT-03 | INT-02, FE-04 |
| TEST-05 | INT-03, DB-07 |
| TEST-07 | TEST-05, TEST-06 |
| ENT-01 | TEST-05 |
| ENT-03 | ENT-01, ENT-02, TEST-07 |

Y con **"relates to"**, sin bloquear: TEST-01 ↔ SRV-03 a SRV-06; TEST-03 ↔ DB-05/DB-06; TEST-04 ↔ BE-04.

**Lo que no bloquea a nadie** y puede empezar apenas se cierren las decisiones: **SRV-03 a SRV-06 y TEST-01 de Edgar**. Las reglas de `EstadoAutenticacion` son lógica pura y no dependen de ninguna otra capa. Es la mejor forma de ganar tiempo.

### 8.5 Quién revisa a quién

Revisa **quien consume** el trabajo, porque es quien sabe si le sirve:

| Autor | Revisor | Por qué |
|---|---|---|
| Kevin | Edgar | Edgar usa los repositorios |
| Edgar | Junior | Junior usa el servicio |
| Junior | Antonio | Antonio consume la API (y el profesor le pide validar el OpenAPI) |
| Antonio | Junior | Junior conoce la API que Antonio consume |
| Documentos (ADR-0005, plan de pruebas, README) | Todo el equipo, al menos una aprobación | Son de todos |

---

## 9. Decisiones que hay que cerrar (tarea DEC-01)

| # | Decisión | Recomendación |
|---|---|---|
| D1 | Criterios de la defensa | Principal **CA-01** y rechazo **CA-03** |
| D2 | Coordinador de la demostración | **Nombre del equipo** |
| D3 | Dónde viven `EstadoAutenticacion` y `Usuario` | Como objetos con reglas, en `dominio/entidades/` (**Edgar**). Kevin es dueño del *Model* (tablas y conversión de filas). **Ojo:** en el tablero, "Entities" está en Persistence. La propuesta lo interpreta así: la entidad *con reglas* va en dominio y la *forma de la fila* va en persistencia. Ver la pregunta para el profesor |
| D4 | Usuario inexistente o inactivo | Igual que credenciales incorrectas (401), **sin** sumar intentos |
| D5 | Ruta y códigos HTTP | `POST /api/autenticacion/login`: 200, 400, 401, **423** y 500 |
| D6 | Campo `codigo` en la respuesta | Sí |
| D7 | Sesión o token después de entrar | No, fuera del alcance |
| D8 | Contraseñas | bcrypt |
| D9 | Pruebas | Jest y Supertest; `inventario_test` separada |
| D10 | Carpetas por capa | En español: `presentacion/`, `dominio/`, `persistencia/` |
| D11 | Scripts SQL | `001_crear_tablas_autenticacion.sql` |
| **D12** | **Concurrencia** (está en el tablero) | Leer y guardar el estado dentro de **una transacción**, bloqueando la fila (`SELECT … FOR UPDATE`). Si el tiempo no alcanza, **documentarlo como limitación conocida** en el ADR-0005, que es honesto y el profesor lo valora. Es la decisión más técnica: conviene discutirla en la reunión |

## 10. Lo que no sé y hay que confirmar

**Con el equipo:** la clave del proyecto de Jira, los estados del tablero (captura), el tipo de integración GitHub–Jira y el nombre del coordinador.

**Con el profesor (opcional, si hay oportunidad antes del jueves):**
- ¿Las entidades que contienen reglas de negocio pueden ubicarse en Service/Domain, dejando en Persistence el *Model* de la tabla? Es la única duda real de interpretación del tablero. La propuesta funciona de cualquier forma, pero conviene no contradecirlo en la defensa.

## 11. Primera actividad: DEC-01, la reunión de decisiones

**Quiénes:** los cuatro. **Duración:** 45 minutos. **Cuándo:** martes, lo antes posible.

**Qué hacer:**
1. Leer juntos la tabla de la sección 9 y decidir las 12. Para cada una, basta con un "sí" o con la alternativa elegida.
2. Nombrar al coordinador.
3. Revisar la propuesta de tareas (sección 8.3) y aprobarla o ajustarla.

**Resultado que debe quedar:** las decisiones escritas. Con eso, en la siguiente actividad redactamos juntos el ADR-0005 y cerramos las preguntas abiertas de `REQ-RF-03.md`, y Edgar puede empezar de inmediato con las reglas de `EstadoAutenticacion`.

**Cómo saber que quedó bien:** ninguna de las 12 queda con un "después vemos".
