<!--
HOW TO USE THIS TEMPLATE
------------------------
1. Copy this file to docs/design/02_Interaction_and_Data_Design.md in your team repository.
2. This is v1.0 of work you started in Class 13 ("Interaction & Contracts Design v0.1").
   It builds on Deliverable 1 and must stay consistent with it. If making behavior and data
   concrete reveals a problem in Deliverable 1, update Deliverable 1 and say so in Section 4.
3. Use YOUR project. Generic examples are reference material only.
4. Sequence diagrams are derived from the Use Cases in your requirements. Do not invent
   business behavior. If something is not specified, mark it as an assumption or an Open Question.
5. If nothing in your system needs to persist, say so in Section 2.1 with your reasons. Do not
   invent a database.
6. Diagrams: Mermaid is preferred (renders on GitHub). PlantUML or another tool is accepted if
   the exported image is committed and embedded in this file.
   Optionally, also add a JPG of each diagram in docs/design/diagrams/ (the Markdown prevails if they differ).
7. Read Design_Deliverable_2_Example.md for the expected level of detail. Do not copy it.
-->

# Sistema de gestión y control de inventario para la operación de productos farmacéuticos — Diseño de Interacción y Datos v1.0

| Campo | Información |
|---|---|
| **Equipo** | Equipo 6 |
| **Integrantes** | Junior Andrés Arrieta Tabaco, Edgar Mauricio Montufar Molano, Kevin Alexis Bermúdez Caicedo y Antonio José Moreno López |
| **Estado** | Listo para revisión |
| **Fecha** | 25/10/2026 |
| **Entradas** | `docs/design/01_Diseno_Arquitectonico_y_Detallado.md`, casos de uso documentados en `docs/req/`, especificación de RF-03 en `docs/requirements/REQ-RF-03.md`, requisito funcional RF-02 (bloqueo de lotes de inventario), requisito funcional RF-03 (bloqueo temporal del acceso después de cinco intentos fallidos), diagrama de clases del Entregable 1 y materiales de la Clase 13 sobre diseño de interacción, datos y contratos. |

---

## 1. Comportamiento — Casos de Uso Seleccionados

### CU-03. Bloquear acceso tras intentos fallidos — RF-03: Bloqueo temporal del acceso después de cinco intentos fallidos

El diagrama representa tres escenarios seleccionados: el flujo principal de bloqueo después del quinto intento fallido consecutivo, el flujo alternativo de autenticación exitosa y la excepción de intento durante un bloqueo vigente.

En el flujo principal, los cuatro intentos fallidos consecutivos anteriores ya se encuentran registrados en PostgreSQL. Se representa el quinto intento, que activa el bloqueo temporal.

```mermaid
sequenceDiagram
    actor U as Usuario registrado en el sistema
    participant FE as Frontend (Aplicación web)
    participant API as Controlador de API
    participant SA as ServicioAutenticacion
    participant RU as RepositorioUsuario
    participant US as usuario: Usuario
    participant REA as RepositorioEstadoAutenticacion
    participant EA as estado: EstadoAutenticacion
    participant BD as PostgreSQL

    Note over U,BD: RF-03: Bloquear acceso tras cinco intentos fallidos consecutivos
    Note over U,SA: Precondición: usuario registrado y activo que intenta autenticarse

    U->>FE: Ingresa nombre de usuario y contraseña
    FE->>API: Solicitar autenticación(nombreUsuario, credencial)
    API->>SA: autenticar(nombreUsuario, credencial)

    SA->>RU: buscarPorNombre(nombreUsuario)
    RU->>BD: Consultar datos del usuario
    BD-->>RU: Devolver datos del usuario
    RU-->>SA: usuario: Usuario

    Note over SA,US: US representa el objeto Usuario recuperado por RU

    SA->>REA: buscarEstado(usuarioId)
    REA->>BD: Consultar intentosFallidos y bloqueadoHasta
    BD-->>REA: Devolver estado almacenado
    REA-->>SA: estado: EstadoAutenticacion

    Note over SA,EA: EA representa el estado recuperado por REA

    SA->>EA: estaBloqueado(ahora)
    Note over EA: Devuelve true si existe bloqueadoHasta y ahora es anterior a esa fecha
    EA-->>SA: bloqueado: Boolean

    alt No existe bloqueo vigente
        SA->>US: verificarCredenciales(credencial)
        US-->>SA: credencialesValidas: Boolean

        alt PRINCIPAL: credenciales incorrectas y cuatro fallos previos
            Note over SA,EA: Los cuatro fallos consecutivos anteriores ya están persistidos

            SA->>EA: registrarFallo(ahora)
            Note over EA: Incrementar intentosFallidos de 4 a 5
            Note over EA: Establecer bloqueadoHasta = ahora + 5 minutos
            EA-->>SA: bloqueado = true

            SA->>REA: guardarEstado(usuarioId, estado)
            REA->>BD: Guardar intentosFallidos y bloqueadoHasta
            BD-->>REA: Confirmar almacenamiento
            REA-->>SA: estadoGuardado: EstadoAutenticacion

            SA-->>API: ResultadoAutenticacion: autenticado=false, mensaje="Acceso bloqueado por 5 minutos", usuario=null
            API-->>FE: Informar bloqueo temporal
            FE-->>U: Mostrar acceso bloqueado durante 5 minutos

        else ALTERNATIVO: credenciales correctas antes de cinco fallos
            SA->>EA: registrarExito()
            Note over EA: Reiniciar intentosFallidos a cero y limpiar bloqueadoHasta
            EA-->>SA: Operación completada

            SA->>REA: guardarEstado(usuarioId, estado)
            REA->>BD: Guardar contador reiniciado y sin bloqueo
            BD-->>REA: Confirmar almacenamiento
            REA-->>SA: estadoGuardado: EstadoAutenticacion

            SA-->>API: ResultadoAutenticacion: autenticado=true, mensaje="Autenticación exitosa", usuario=usuario
            API-->>FE: Informar autenticación exitosa
            FE-->>U: Permitir acceso al sistema
        end

    else EXCEPCIÓN: existe un bloqueo vigente
        Note over SA,EA: No validar credenciales ni modificar intentosFallidos o bloqueadoHasta

        SA-->>API: ResultadoAutenticacion: autenticado=false, mensaje="Bloqueo temporal vigente", usuario=null
        API-->>FE: Informar bloqueo temporal vigente
        FE-->>U: Mostrar que debe esperar hasta que finalice el bloqueo
    end

    Note over SA,EA: Al finalizar los 5 minutos, estaBloqueado(ahora) devuelve false en una nueva consulta y permite evaluar otro intento
```

### Correspondencia entre los flujos y las operaciones del Entregable 1

| Paso o flujo del caso de uso | Mensaje(s) en el diagrama | Información intercambiada | Operación definida en el Entregable 1 |
|---|---|---|---|
| **Flujo principal: bloqueo tras el quinto intento fallido consecutivo** | U → FE: Ingresa nombre de usuario y contraseña.<br>FE → API: Solicitar autenticación(nombreUsuario, credencial).<br>API → SA: autenticar(nombreUsuario, credencial).<br>SA → RU: buscarPorNombre(nombreUsuario).<br>SA → REA: buscarEstado(usuarioId).<br>SA → EA: estaBloqueado(ahora).<br>SA → US: verificarCredenciales(credencial).<br>SA → EA: registrarFallo(ahora).<br>EA → SA: bloqueado=true.<br>SA → REA: guardarEstado(usuarioId, estado).<br>REA → BD: Guardar intentosFallidos y bloqueadoHasta.<br>REA → SA: estadoGuardado: EstadoAutenticacion.<br>SA → API: ResultadoAutenticacion con autenticado=false y mensaje de bloqueo.<br>API → FE: Informar bloqueo temporal.<br>FE → U: Mostrar acceso bloqueado durante 5 minutos. | Nombre de usuario, credencial, objeto Usuario y estado de autenticación con cuatro fallos consecutivos previos. Se comprueba que no exista bloqueo vigente y que las credenciales sean incorrectas. El contador aumenta de cuatro a cinco y se establece `bloqueadoHasta = ahora + 5 minutos`. `registrarFallo(ahora)` devuelve `true`, indicando que el usuario queda bloqueado en el estado actualizado. Después se guarda el estado en PostgreSQL y `guardarEstado(...)` devuelve el objeto `EstadoAutenticacion` guardado. Solo entonces se comunica el resultado con `autenticado=false`, mensaje de bloqueo y `usuario=null`. | `ServicioAutenticacion.autenticar(nombreUsuario: String, credencial: String): ResultadoAutenticacion`<br>`RepositorioUsuario.buscarPorNombre(nombre: String): Usuario`<br>`RepositorioEstadoAutenticacion.buscarEstado(usuarioId: Integer): EstadoAutenticacion`<br>`EstadoAutenticacion.estaBloqueado(ahora: Timestamp): Boolean`<br>`Usuario.verificarCredenciales(credencial: String): Boolean`<br>`EstadoAutenticacion.registrarFallo(ahora: Timestamp): Boolean`<br>`RepositorioEstadoAutenticacion.guardarEstado(usuarioId: Integer, estado: EstadoAutenticacion): EstadoAutenticacion` |
| **Flujo alternativo: autenticación exitosa antes de alcanzar cinco fallos** | Se realizan la recepción de credenciales, la búsqueda del usuario y la consulta del estado.<br>SA → EA: estaBloqueado(ahora).<br>SA → US: verificarCredenciales(credencial).<br>SA → EA: registrarExito().<br>SA → REA: guardarEstado(usuarioId, estado).<br>REA → BD: Guardar contador reiniciado y sin bloqueo.<br>REA → SA: estadoGuardado: EstadoAutenticacion.<br>SA → API: ResultadoAutenticacion con autenticado=true y el usuario autenticado.<br>API → FE: Informar autenticación exitosa.<br>FE → U: Permitir acceso al sistema. | Credenciales válidas y estado sin bloqueo vigente. Se reinicia `intentosFallidos` a cero y se limpia `bloqueadoHasta`. `registrarExito()` conserva su retorno `void`. Se guarda el estado actualizado en PostgreSQL y `guardarEstado(...)` devuelve el objeto `EstadoAutenticacion` guardado. Después se devuelve un resultado con `autenticado=true`, mensaje de éxito y el usuario autenticado. | `ServicioAutenticacion.autenticar(nombreUsuario: String, credencial: String): ResultadoAutenticacion`<br>`RepositorioUsuario.buscarPorNombre(nombre: String): Usuario`<br>`RepositorioEstadoAutenticacion.buscarEstado(usuarioId: Integer): EstadoAutenticacion`<br>`EstadoAutenticacion.estaBloqueado(ahora: Timestamp): Boolean`<br>`Usuario.verificarCredenciales(credencial: String): Boolean`<br>`EstadoAutenticacion.registrarExito(): void`<br>`RepositorioEstadoAutenticacion.guardarEstado(usuarioId: Integer, estado: EstadoAutenticacion): EstadoAutenticacion` |
| **Excepción: intento de autenticación durante un bloqueo vigente** | Se realizan la recepción de credenciales, la búsqueda del usuario y la consulta del estado.<br>SA → EA: estaBloqueado(ahora).<br>EA → SA: bloqueado=true.<br>SA → API: ResultadoAutenticacion con autenticado=false y mensaje de bloqueo vigente.<br>API → FE: Informar bloqueo temporal vigente.<br>FE → U: Mostrar que debe esperar hasta que finalice el bloqueo. | Identificación del usuario, estado almacenado y fecha de finalización del bloqueo. Se determina que el bloqueo continúa vigente y se devuelve un resultado con `autenticado=false`, mensaje de bloqueo y `usuario=null`. No se validan nuevamente las credenciales ni se modifica el estado almacenado. | `ServicioAutenticacion.autenticar(nombreUsuario: String, credencial: String): ResultadoAutenticacion`<br>`RepositorioUsuario.buscarPorNombre(nombre: String): Usuario`<br>`RepositorioEstadoAutenticacion.buscarEstado(usuarioId: Integer): EstadoAutenticacion`<br>`EstadoAutenticacion.estaBloqueado(ahora: Timestamp): Boolean` |



### CU-02. Bloquear lote de inventario — RF-02: Bloquear lotes de inventario

El diagrama representa tres escenarios: bloqueo exitoso del lote, rechazo por falta de permiso y error de persistencia.

Precondiciones: el usuario está autenticado, tiene acceso al módulo de inventario y el lote seleccionado existe. Para los escenarios representados, el lote continúa existiendo durante la operación. El permiso para bloquear se comprueba en el backend.

```mermaid
sequenceDiagram
    actor R as Regente de farmacia
    participant FE as Frontend (aplicación web)
    participant API as Controlador de API
    participant SL as ServicioLote
    participant SA as ServicioAutenticacion
    participant USR as usuario: Usuario
    participant RL as RepositorioLote
    participant LOT as lote: Lote
    participant BD as PostgreSQL

    Note over API,USR: El controlador obtiene el usuario de la sesión autenticada
    Note over R,BD: El regente ya eligió un producto del inventario

    R->>FE: Consulta los lotes del producto
    FE->>API: Solicitar lotes(productoId)
    API->>SL: consultarLotes(productoId)
    SL->>RL: buscarPorProducto(productoId)
    RL->>BD: Consultar lotes del producto
    BD-->>RL: Devolver lotes registrados
    RL-->>SL: Lista de lotes
    SL-->>API: Lista de lotes
    API-->>FE: Informar lotes registrados
    FE-->>R: Mostrar lotes del producto

    R->>FE: Selecciona el lote que desea bloquear
    FE->>API: Solicitar consulta de lote(loteId)
    API->>SL: consultarLote(loteId)
    SL->>RL: buscarPorId(loteId)
    RL->>BD: Consultar datos del lote
    BD-->>RL: Devolver datos del lote
    RL-->>SL: lote: Lote
    SL-->>API: Lote consultado
    API-->>FE: Informar datos del lote
    FE-->>R: Mostrar información del lote seleccionado

    R->>FE: Selecciona Bloquear lote e indica el motivo
    FE->>API: Solicitar bloqueo(loteId, motivo)
    API->>SL: bloquearLote(loteId, usuario, motivo)

    SL->>SA: autorizar(usuario, "BLOQUEAR_LOTE")
    SA->>USR: tienePermiso("BLOQUEAR_LOTE")
    USR-->>SA: permisoConcedido: Boolean
    SA-->>SL: autorizado: Boolean

    alt Usuario autorizado
        SL->>RL: buscarPorId(loteId)
        RL->>BD: Consultar datos actuales del lote
        BD-->>RL: Devolver datos del lote existente
        RL-->>SL: lote: Lote

        Note over SL,LOT: LOT representa el objeto Lote recuperado por RL

        SL->>LOT: bloquear(usuario, motivo)
        Note over LOT: Establecer estado BLOQUEADO, motivoBloqueo y fechaBloqueo
        Note over LOT: Asociar el usuario que realiza el bloqueo
        LOT-->>SL: Operación completada

        SL->>RL: guardar(lote)
        RL->>BD: Guardar estado y datos del bloqueo

        alt PRINCIPAL: almacenamiento exitoso
            BD-->>RL: Confirmar almacenamiento
            RL-->>SL: Lote guardado
            SL-->>API: Lote bloqueado
            API-->>FE: Informar bloqueo exitoso
            FE-->>R: Confirmar que el lote fue bloqueado

            Note over R,BD: Consulta posterior para verificar estado y permanencia del bloqueo

            R->>FE: Consulta nuevamente el lote
            FE->>API: Solicitar consulta de lote(loteId)
            API->>SL: consultarLote(loteId)
            SL->>RL: buscarPorId(loteId)
            RL->>BD: Consultar datos del lote
            BD-->>RL: Devolver lote con estado BLOQUEADO
            RL-->>SL: Lote consultado
            SL-->>API: Lote consultado
            API-->>FE: Informar datos del lote
            FE-->>R: Mostrar lote en estado Bloqueado

        else EXCEPCIÓN: error al guardar el bloqueo
            BD-->>RL: Error de almacenamiento
            RL-->>SL: Propagar error de persistencia
            SL-->>API: Informar que no se pudo completar el bloqueo
            API-->>FE: Informar error del sistema
            FE-->>R: Mostrar que no fue posible completar el bloqueo

            Note over SL,BD: No confirmar el bloqueo como persistido
        end

    else ALTERNATIVO: usuario sin permiso
        SL-->>API: Informar rechazo por falta de permiso
        API-->>FE: Informar error de autorización
        FE-->>R: Mostrar que no tiene permiso para bloquear lotes

        Note over SL,BD: No modificar ni guardar el estado del lote
    end

    Note over LOT: Mientras el lote esté BLOQUEADO, sus unidades no deben habilitarse para salida
```

### Correspondencia entre los flujos y las operaciones del Entregable 1

| Paso o flujo del caso de uso | Mensaje(s) en el diagrama | Información intercambiada | Operación definida en el Entregable 1 |
|---|---|---|---|
| **Flujo principal: bloqueo exitoso de un lote** | R → FE: Consulta los lotes del producto.<br>API → SL: consultarLotes(productoId).<br>SL → RL: buscarPorProducto(productoId).<br>R → FE: Selecciona el lote.<br>API → SL: consultarLote(loteId).<br>SL → RL: buscarPorId(loteId).<br>R → FE: Selecciona Bloquear lote e indica el motivo.<br>API → SL: bloquearLote(loteId, usuario, motivo).<br>SL → SA: autorizar(usuario, "BLOQUEAR_LOTE").<br>SA → USR: tienePermiso("BLOQUEAR_LOTE").<br>SL → RL: buscarPorId(loteId).<br>SL → LOT: bloquear(usuario, motivo).<br>SL → RL: guardar(lote).<br>RL → BD: Guardar estado y datos del bloqueo.<br>FE → R: Confirmar bloqueo exitoso.<br>R → FE: Consulta nuevamente el lote.<br>API → SL: consultarLote(loteId).<br>SL → RL: buscarPorId(loteId).<br>FE → R: Mostrar lote en estado Bloqueado. | Identificador del producto y del lote, usuario autenticado, permiso solicitado, motivo del bloqueo y datos del lote. Se establece el estado `BLOQUEADO`, se registran el motivo, la fecha y el usuario responsable, y se guarda el cambio en PostgreSQL. Una consulta posterior recupera el lote y muestra que permanece bloqueado. | `ServicioLote.consultarLotes(productoId: Integer): List<Lote>`<br>`RepositorioLote.buscarPorProducto(productoId: Integer): List<Lote>`<br>`ServicioLote.consultarLote(loteId: Integer): Lote`<br>`RepositorioLote.buscarPorId(loteId: Integer): Lote`<br>`ServicioLote.bloquearLote(loteId: Integer, usuario: Usuario, motivo: String): Lote`<br>`ServicioAutenticacion.autorizar(usuario: Usuario, permiso: String): Boolean`<br>`Usuario.tienePermiso(permiso: String): Boolean`<br>`Lote.bloquear(usuario: Usuario, motivo: String): void`<br>`RepositorioLote.guardar(lote: Lote): Lote` |
| **Flujo alternativo: rechazo por falta de permiso** | API → SL: bloquearLote(loteId, usuario, motivo).<br>SL → SA: autorizar(usuario, "BLOQUEAR_LOTE").<br>SA → USR: tienePermiso("BLOQUEAR_LOTE").<br>USR → SA: false.<br>SA → SL: false.<br>SL → API: Informar rechazo por falta de permiso.<br>API → FE: Informar error de autorización.<br>FE → R: Mostrar que no tiene permiso para bloquear lotes. | Usuario autenticado, permiso `BLOQUEAR_LOTE` y resultado negativo de autorización. Se rechaza la solicitud sin modificar el lote ni guardar cambios. | `ServicioLote.bloquearLote(loteId: Integer, usuario: Usuario, motivo: String): Lote`<br>`ServicioAutenticacion.autorizar(usuario: Usuario, permiso: String): Boolean`<br>`Usuario.tienePermiso(permiso: String): Boolean` |
| **Excepción: error al guardar el bloqueo** | SL → RL: guardar(lote).<br>RL → BD: Guardar estado y datos del bloqueo.<br>BD → RL: Error de almacenamiento.<br>RL → SL: Propagar error de persistencia.<br>SL → API: Informar que no se pudo completar el bloqueo.<br>API → FE: Informar error del sistema.<br>FE → R: Mostrar que no fue posible completar el bloqueo. | Datos del lote con el bloqueo preparado y error producido al intentar almacenarlos en PostgreSQL. El error se propaga hasta la interfaz y no se confirma el bloqueo como persistido. | `RepositorioLote.guardar(lote: Lote): Lote`<br>`ServicioLote.bloquearLote(loteId: Integer, usuario: Usuario, motivo: String): Lote` |


## 2. Diseño de datos

### 2.1 Información principal que necesita el sistema

El diseño de datos se centra en **RF-03 — Bloqueo temporal de acceso por intentos fallidos** y su caso de uso **CU-03 — Bloquear acceso tras intentos fallidos**, porque es el requisito que se implementará en la entrega final, conforme al ADR-0004.


| Información | Necesitada por (casos de uso) | ¿Persistida? | ¿Por qué (o por qué no)? |
|---|---|---|---|
| Datos de los usuarios | CU-03 | Sí | Permiten encontrar al usuario por su `nombreUsuario` y verificar su contraseña con `Usuario.verificarCredenciales(credencial)`. Se conservan en la tabla `usuario`: `usuario_id`, `nombre`, `nombre_usuario`, `credencial_hash` y `activo`. La contraseña se guarda como hash (`credencial_hash`), nunca en texto plano. |
| Rol del usuario | CU-03, solo como dato asociado al usuario | Sí | El diagrama de clases establece que cada `Usuario` tiene asignado un `Rol`, por lo que la tabla `usuario` lo referencia mediante `rol_id`. CU-03 no evalúa el rol ni sus permisos para decidir el bloqueo. |
| Estado de autenticación | CU-03 | Sí | Conserva `intentosFallidos` y `bloqueadoHasta` en la tabla `estado_autenticacion` (`intentos_fallidos` y `bloqueado_hasta`). Así, los intentos acumulados y el bloqueo de cinco minutos no se pierden si el servidor se reinicia (ADR-0003, CA-06). |
| Contraseña ingresada en cada intento | CU-03 | No | Solo se usa durante la solicitud para compararla con `credencial_hash`. Guardarla expondría la contraseña del usuario. |
| Fecha y hora del intento (`ahora`) | CU-03 | No, como dato independiente | El backend la obtiene en cada intento para evaluar `estaBloqueado(ahora)` y, en el quinto fallo, calcular `bloqueadoHasta = ahora + 5 minutos`. Solo se conserva su efecto en `bloqueado_hasta`; se toma del reloj del servidor y no del cliente (REST-01). |
| Historial de cada intento de autenticación | CU-03 | No | RF-03 solo necesita el número de fallos consecutivos, que ya guarda `intentos_fallidos`. El registro de intentos exitosos está fuera del alcance de CU-03. |
| Resultado de autenticación | CU-03 | No, como registro independiente | `ResultadoAutenticacion` comunica el resultado del intento mediante `autenticado`, `mensaje` y la referencia opcional a `usuario`. Lo que debe conservarse está en `estado_autenticacion`. |
| Mensaje mostrado al usuario | CU-03 | No | El frontend lo muestra a partir de la respuesta de la API ("Acceso bloqueado por 5 minutos", "Bloqueo temporal vigente" o "Autenticación exitosa"). No se guarda una copia. |
| Permisos de los roles | Ninguno en CU-03 | No se modela en este diseño | Los permisos (`Permiso` y su asignación a `Rol`) se usan para autorizar acciones como bloquear un lote (CU-02). El bloqueo por intentos fallidos no los consulta. |

### 2.2 Modelo de datos

Se utiliza un modelo relacional porque CU-03 necesita conservar información estructurada sobre los usuarios y su estado de autenticación, manteniendo una relación consistente entre cada usuario y su contador de intentos fallidos.

PostgreSQL almacena los datos de forma persistente y permite aplicar claves primarias, claves foráneas, restricciones de unicidad y validaciones sobre los valores almacenados. Las reglas del bloqueo temporal se ejecutan en el backend (REST-01); la base de datos conserva sus resultados e impide guardar estados inválidos.

#### Modelo relacional

```mermaid
erDiagram
    rol ||--o{ usuario : "asignado a"
    usuario ||--|| estado_autenticacion : posee

    rol {
        integer rol_id PK
        varchar nombre
        varchar descripcion
    }

    usuario {
        integer usuario_id PK
        integer rol_id FK
        varchar nombre
        varchar nombre_usuario UK
        varchar credencial_hash
        boolean activo
    }

    estado_autenticacion {
        integer usuario_id PK, FK
        integer intentos_fallidos
        timestamptz bloqueado_hasta
    }
```

**Correspondencia con el diagrama de clases:**

| Clase | Tabla | Atributo (`camelCase`) → columna (`snake_case`) |
|---|---|---|
| `Rol` | `rol` | `rolId` → `rol_id`, `nombre` → `nombre`, `descripcion` → `descripcion` |
| `Usuario` | `usuario` | `usuarioId` → `usuario_id`, `nombre` → `nombre`, `nombreUsuario` → `nombre_usuario`, `credencialHash` → `credencial_hash`, `activo` → `activo`. La asociación con `Rol` se representa con `rol_id`. |
| `EstadoAutenticacion` | `estado_autenticacion` | `intentosFallidos` → `intentos_fallidos`, `bloqueadoHasta` → `bloqueado_hasta`. La columna `usuario_id` identifica al usuario dueño del estado. |

**Descripción del modelo:**

- `usuario` almacena a las personas registradas que pueden autenticarse. `nombre_usuario` es único porque `RepositorioUsuario.buscarPorNombre(nombre)` debe devolver un solo usuario. La contraseña se conserva únicamente como hash en `credencial_hash`.
- `rol` almacena los roles del sistema. Cada usuario tiene exactamente un rol y un rol puede estar asignado a varios usuarios.
- `estado_autenticacion` conserva el contador de fallos consecutivos (`intentos_fallidos`) y la fecha y hora hasta la que el acceso permanece bloqueado (`bloqueado_hasta`). Existe un registro por usuario: `usuario_id` es a la vez clave primaria y clave foránea hacia `usuario`.
- La clase `EstadoAutenticacion` no tiene un atributo `usuarioId`. El vínculo con el usuario lo maneja `RepositorioEstadoAutenticacion`, que recibe `usuarioId` en `buscarEstado(usuarioId)` y `guardarEstado(usuarioId, estado)` y lo usa como clave de la tabla.
- `bloqueado_hasta` es nulo cuando no hay un bloqueo establecido. Una fecha almacenada no implica por sí sola un bloqueo vigente: el backend la compara con la hora actual mediante `estaBloqueado(ahora)`. Cuando la fecha ya pasó, el bloqueo deja de estar vigente sin necesidad de borrar el registro ni de ejecutar una tarea periódica.
- Los campos temporales representan instantes y se almacenan como `timestamp with time zone` (`timestamptz`), para que la comparación con la hora del servidor sea consistente.
- Los repositorios hacen la conversión entre los nombres en `snake_case` de la base de datos y los nombres en `camelCase` del código JavaScript, conforme al ADR-0004.


#### Entidades y restricciones

| Entidad (tabla) | Significado en el sistema | Identificador | Restricciones (requeridos, únicos, valores permitidos) |
|---|---|---|---|
| `rol` | Rol asignado a los usuarios. | `rol_id` | Clave primaria obligatoria. `nombre` es obligatorio y no puede estar vacío. `descripcion` es opcional. |
| `usuario` | Usuario registrado que puede intentar autenticarse. | `usuario_id` | Clave primaria obligatoria. `rol_id` es obligatorio y debe referenciar un rol existente. `nombre` es obligatorio. `nombre_usuario` es obligatorio y único. `credencial_hash` es obligatorio y nunca contiene la contraseña en texto plano. `activo` es obligatorio e indica si la cuenta está habilitada. |
| `estado_autenticacion` | Estado de seguridad del acceso de un usuario. | `usuario_id` | Clave primaria y foránea que referencia a un usuario existente; un solo registro por usuario. Se crea junto con el usuario, con `intentos_fallidos = 0` y `bloqueado_hasta` nulo, porque `buscarEstado(usuarioId)` trata la ausencia del registro como un error. `intentos_fallidos` es obligatorio y está entre 0 y 5 (`MAX_INTENTOS_FALLIDOS`). `bloqueado_hasta` es opcional. Combinaciones válidas: menos de cinco fallos y `bloqueado_hasta` nulo, o cinco fallos y `bloqueado_hasta` con valor. El backend establece el bloqueo de cinco minutos al registrar el quinto fallo consecutivo y no incrementa el contador durante un bloqueo vigente. |

### 2.3 Propiedad de los datos

La propiedad indica qué componente controla las reglas de modificación de la información. Los repositorios proporcionan acceso a la persistencia, pero no sustituyen las responsabilidades del módulo funcional. En CU-03, toda la información persistente pertenece al **módulo de autenticación y autorización**.

| Información | Propietario autorizado (componente responsable de mantenerla) | Consumido por (lo utiliza sin ser propietario) | Acceso a través de |
|---|---|---|---|
| Datos de los usuarios (tabla `usuario`) | Módulo de autenticación y autorización | Controlador de API y frontend, que reciben los datos del usuario autenticado dentro de `ResultadoAutenticacion`, sin `credencialHash` | `ServicioAutenticacion` recupera al usuario con `RepositorioUsuario.buscarPorNombre(nombre)`. La comprobación de la contraseña se delega en `Usuario.verificarCredenciales(credencial)`. CU-03 solo consulta estos datos; no los modifica. |
| Rol del usuario (tabla `rol` y columna `usuario.rol_id`) | Módulo de autenticación y autorización | Ningún componente lo consulta durante CU-03 | Se recupera como parte del usuario mediante `RepositorioUsuario`. CU-03 no lo modifica ni lo usa para decidir el bloqueo. |
| Estado de autenticación (tabla `estado_autenticacion`) | Módulo de autenticación y autorización. Solo `ServicioAutenticacion` decide cuándo cambia, aplicando las reglas de `EstadoAutenticacion` | Controlador de API y frontend, que reciben el resultado del intento para informar al usuario | `ServicioAutenticacion` consulta el estado con `RepositorioEstadoAutenticacion.buscarEstado(usuarioId)`, lo modifica con `EstadoAutenticacion.registrarFallo(ahora)` o `registrarExito()` y lo guarda con `RepositorioEstadoAutenticacion.guardarEstado(usuarioId, estado)`. |

**Restricciones de acceso derivadas de la propiedad:**

- El frontend solo envía `nombreUsuario` y `credencial`, y muestra el `mensaje` recibido. Nunca envía, lee ni modifica `intentosFallidos` o `bloqueadoHasta`, para que el bloqueo no pueda omitirse desde el navegador (REST-01).
- El controlador de API recibe la solicitud, invoca `ServicioAutenticacion.autenticar(nombreUsuario, credencial)` y devuelve la respuesta. No accede a los repositorios ni decide si el usuario está bloqueado.
- Los repositorios leen y escriben en PostgreSQL, y convierten los nombres entre `snake_case` y `camelCase`. No aplican reglas del bloqueo: `RepositorioEstadoAutenticacion` guarda el estado que recibe, sin recalcularlo.

### 2.4 Reglas de negocio e invariantes aplicadas a los datos

Las reglas RN-01 a RN-07 provienen de la documentación de RF-03 (`REQ-RF-03.md`). Además, se incluyen la restricción REST-01 y las invariantes de los datos definidas en la sección 2.2.

| Regla de negocio o invariante | Dónde se aplica (lógica del componente, restricción de datos o ambas) | Cómo se aplica |
|---|---|---|
| **RN-01 — Límite de intentos fallidos.** Se pueden acumular hasta cuatro fallos consecutivos; el quinto activa el bloqueo. | Ambas | `EstadoAutenticacion.registrarFallo(ahora)` incrementa `intentosFallidos` y, al llegar a `MAX_INTENTOS_FALLIDOS` (5), activa el bloqueo y devuelve `true`. `ServicioAutenticacion` guarda el estado con `RepositorioEstadoAutenticacion.guardarEstado(usuarioId, estado)`. PostgreSQL impide guardar `intentos_fallidos` fuera del rango de 0 a 5. |
| **RN-02 — Reinicio del contador por autenticación exitosa.** | Ambas | Si no hay bloqueo vigente y `Usuario.verificarCredenciales(credencial)` devuelve `true`, `EstadoAutenticacion.registrarExito()` deja `intentosFallidos` en cero y `bloqueadoHasta` sin valor. El servicio guarda el estado antes de devolver el resultado exitoso. |
| **RN-03 — Duración del bloqueo temporal.** Cinco minutos contados desde que se activa. | Ambas | Al registrar el quinto fallo, `registrarFallo(ahora)` establece `bloqueadoHasta = ahora + DURACION_BLOQUEO_MINUTOS` (5). `ahora` se obtiene del reloj del servidor (REST-01, SUP-01) y la fecha se guarda en `bloqueado_hasta` como `timestamptz`. |
| **RN-04 — Restricción de autenticación durante el bloqueo.** Se rechaza cualquier intento, con credenciales correctas o incorrectas. | Lógica del componente | `ServicioAutenticacion` consulta `EstadoAutenticacion.estaBloqueado(ahora)` antes de verificar la contraseña. Si devuelve `true`, rechaza el intento sin llamar a `verificarCredenciales(credencial)`, de modo que una contraseña correcta tampoco concede acceso. |
| **RN-05 — Finalización automática del bloqueo.** | Lógica del componente | `estaBloqueado(ahora)` devuelve `true` solo si existe `bloqueadoHasta` y `ahora` es anterior a esa fecha. Al alcanzarla, devuelve `false` y se evalúa el nuevo intento. La finalización es automática porque no requiere la intervención de un administrador ni un proceso en segundo plano: el sistema la reconoce en el siguiente intento, comparando la hora actual con `bloqueado_hasta`. |
| **RN-06 — Conservación del período de bloqueo.** Los intentos durante el bloqueo no lo reinician ni lo extienden. | Lógica del componente | Cuando `estaBloqueado(ahora)` devuelve `true`, el servicio no invoca `registrarFallo(ahora)` ni `guardarEstado(usuarioId, estado)`. Por eso `intentos_fallidos` y `bloqueado_hasta` no cambian y el bloqueo termina en la hora establecida inicialmente. |
| **RN-07 — Nuevo ciclo después de un bloqueo finalizado.** | Ambas | RN-05 permite un nuevo intento al terminar el bloqueo y RN-07 define qué pasa con el contador: si ese intento falla, `registrarFallo(ahora)` reconoce el bloqueo vencido, inicia un nuevo ciclo y deja `intentosFallidos = 1` y `bloqueadoHasta` sin valor. Si el intento tiene éxito, se aplica RN-02. El servicio persiste el resultado. |
| **REST-01 — Control exclusivo en el backend.** | Lógica del componente | El contador, la hora y el bloqueo se calculan solo en `ServicioAutenticacion` y `EstadoAutenticacion`. El frontend envía únicamente `nombreUsuario` y `credencial`; no puede enviar ni modificar `intentosFallidos` o `bloqueadoHasta`. |
| **Persistencia del estado de bloqueo** (CA-06, ADR-0003). | Ambas | El estado se guarda en `estado_autenticacion` antes de comunicar el resultado del intento, por lo que el contador y el bloqueo se conservan aunque el servidor se reinicie. |
| **Un error de persistencia no concede acceso** (ADR-0003). | Lógica del componente | Si no puede consultarse o guardarse el estado, `ServicioAutenticacion` informa un error técnico y no devuelve una autenticación exitosa. La falta del registro de estado tampoco se interpreta como ausencia de bloqueo. |
| **Combinaciones válidas del estado.** | Restricción de datos | PostgreSQL solo acepta dos combinaciones: menos de cinco fallos con `bloqueado_hasta` nulo, o cinco fallos con `bloqueado_hasta` con valor. Así se impide, por ejemplo, guardar cinco fallos sin fecha de bloqueo. |
| **Un estado de autenticación por usuario.** | Restricción de datos | `estado_autenticacion.usuario_id` es clave primaria y foránea hacia `usuario`. El registro se crea junto con el usuario, con `intentos_fallidos = 0` y `bloqueado_hasta` nulo. |
| **Nombre de usuario único y contraseña protegida.** | Ambas | `usuario.nombre_usuario` es único, para que `buscarPorNombre(nombre)` encuentre un solo usuario. `usuario.credencial_hash` guarda solo el hash; la contraseña ingresada no se almacena y el hash nunca se envía al frontend. |

---

## 3. Contrato de interfaz

Seleccionamos la operación `autenticar` porque es la que coordina todo el comportamiento de RF-03. Desde ella se revisa si existe un bloqueo vigente, se verifica la contraseña, se actualiza el contador de intentos fallidos y se guarda el estado en PostgreSQL. También es el punto por donde la solicitud del frontend entra a la lógica del backend, por lo que un error en esta operación podría dar acceso a quien no debe o bloquear a un usuario de forma incorrecta.

**Interacción seleccionada (del diagrama de CU-03, mensaje `autenticar(nombreUsuario, credencial)`):**

`Controlador de API → ServicioAutenticacion: autenticar(nombreUsuario, credencial)`

| Elemento | Especificación |
|---|---|
| **Operación y propósito** | `ServicioAutenticacion.autenticar(nombreUsuario: String, credencial: String): ResultadoAutenticacion` procesa un intento de inicio de sesión. Busca al usuario con `RepositorioUsuario.buscarPorNombre(nombre)`, recupera su estado con `RepositorioEstadoAutenticacion.buscarEstado(usuarioId)` y revisa con `EstadoAutenticacion.estaBloqueado(ahora)` si el acceso está bloqueado. Si no lo está, verifica la contraseña con `Usuario.verificarCredenciales(credencial)`, actualiza el estado con `registrarFallo(ahora)` o `registrarExito()` y lo guarda con `guardarEstado(usuarioId, estado)` antes de devolver el resultado. |
| **Entrada (parámetros y tipos)** | `nombreUsuario: String`: nombre de usuario ingresado en el formulario; no puede estar vacío.<br>`credencial: String`: contraseña ingresada; no puede estar vacía. Solo se usa durante la solicitud para compararla con `credencialHash` y nunca se guarda. |
| **Salida (resultado exitoso y estructura de datos)** | Un objeto `ResultadoAutenticacion` con `autenticado: Boolean`, `mensaje: String` y `usuario: Usuario`, este último opcional. Si la autenticación es exitosa, `autenticado = true`, `mensaje = "Autenticación exitosa"` y `usuario` contiene al usuario autenticado. Si el intento es rechazado, `autenticado = false`, `usuario = null` y el mensaje indica el motivo: `"Credenciales incorrectas"`, `"Acceso bloqueado por 5 minutos"` o `"Bloqueo temporal vigente"`. La respuesta que llega al frontend nunca incluye `credencialHash`. |
| **Precondiciones (qué debe cumplir quien invoca la operación)** | El controlador entrega los dos parámetros con los tipos indicados. El usuario está registrado y activo (SUP-02) y tiene su registro en `estado_autenticacion`. El backend dispone de la hora del servidor para obtener `ahora` (SUP-01). |
| **Postcondiciones (qué se garantiza si la operación termina correctamente)** | **Principal — quinto fallo consecutivo:** con cuatro fallos previos y una contraseña incorrecta, queda guardado `intentos_fallidos = 5` y `bloqueado_hasta = ahora + 5 minutos`, y se devuelve `autenticado = false` con el mensaje `"Acceso bloqueado por 5 minutos"` (RN-01, RN-03).<br>**Alternativo — autenticación exitosa:** sin bloqueo vigente y con la contraseña correcta, queda guardado `intentos_fallidos = 0` y `bloqueado_hasta` nulo, y se devuelve `autenticado = true` con el usuario (RN-02).<br>**Excepción — intento durante el bloqueo:** si `estaBloqueado(ahora)` devuelve `true`, no se verifica la contraseña ni se modifica el estado guardado, y se devuelve `autenticado = false` con el mensaje `"Bloqueo temporal vigente"` (RN-04, RN-06).<br>**Fallo antes del límite:** con menos de cuatro fallos previos y una contraseña incorrecta, el contador aumenta en uno, no se activa el bloqueo y se devuelve `"Credenciales incorrectas"`.<br>**Fallo después de un bloqueo vencido:** el contador inicia un nuevo ciclo con `intentos_fallidos = 1` y `bloqueado_hasta` nulo (RN-07, CA-08). |
| **Resultados de fallo (cada fallo y estado posterior)** | **Usuario no encontrado:** se informa el error y no se crea ni se modifica ningún estado. Este caso queda fuera de los tres escenarios del diagrama.<br>**Estado de autenticación inexistente:** se informa un error técnico. La falta del registro no se toma como ausencia de bloqueo.<br>**Error al consultar o guardar en PostgreSQL:** se informa un error técnico y no se concede el acceso. No se confirma un bloqueo ni una autenticación exitosa que no haya quedado guardada, y el estado almacenado permanece como estaba (ADR-0003).<br>**Fallo técnico al verificar la contraseña:** se informa el error y no se concede el acceso.<br>Una contraseña incorrecta o un bloqueo vigente no son errores técnicos: son rechazos previstos y se comunican mediante `ResultadoAutenticacion`. |
| **Invariantes y efectos secundarios (qué debe mantenerse y qué puede cambiar)** | El bloqueo se revisa siempre antes de verificar la contraseña (RN-04). Durante un bloqueo vigente no cambian `intentos_fallidos` ni `bloqueado_hasta` (RN-06). El estado se guarda antes de devolver el resultado del intento. La hora y el contador se controlan únicamente en el backend (REST-01). `intentos_fallidos` se mantiene entre 0 y 5, con las combinaciones válidas de la sección 2.2. La operación solo puede modificar el registro de `estado_autenticacion` del usuario que intenta autenticarse: no cambia los datos del usuario ni su rol, no guarda la contraseña ingresada y no expone el hash. |

### Ejemplos verificables

Los tres primeros ejemplos corresponden a los escenarios del diagrama de secuencia de CU-03. Los demás comprueban casos adicionales que cubre el contrato. Los nombres de usuario y las contraseñas son datos ficticios de prueba.

| Caso | Estado previo | Solicitud | Resultado esperado |
|---|---|---|---|
| Quinto fallo consecutivo (principal) | `auxiliar01` tiene `intentos_fallidos = 4` y `bloqueado_hasta` nulo. El intento llega a las 16:20. | `autenticar("auxiliar01", "claveIncorrecta")` | `verificarCredenciales` devuelve `false` y `registrarFallo(ahora)` devuelve `true`. Queda guardado `intentos_fallidos = 5` y `bloqueado_hasta = 16:25`. Se devuelve `autenticado = false`, `"Acceso bloqueado por 5 minutos"` y `usuario = null`. |
| Autenticación exitosa (alternativo) | `regente01` tiene `intentos_fallidos = 3` y no tiene bloqueo vigente. | `autenticar("regente01", "claveCorrecta")` | `verificarCredenciales` devuelve `true` y se ejecuta `registrarExito()`. Queda guardado `intentos_fallidos = 0` y `bloqueado_hasta` nulo. Se devuelve `autenticado = true`, `"Autenticación exitosa"` y el usuario sin `credencialHash`. |
| Intento durante el bloqueo (excepción) | `auxiliar01` está bloqueado hasta las 16:25. Intenta entrar a las 16:22 con su contraseña correcta. | `autenticar("auxiliar01", "claveCorrecta")` | `estaBloqueado(ahora)` devuelve `true`. No se llama a `verificarCredenciales`, `registrarFallo`, `registrarExito` ni `guardarEstado`. Se devuelve `autenticado = false` y `"Bloqueo temporal vigente"`. El bloqueo sigue terminando a las 16:25. |
| Fallo antes del límite | `auxiliar02` tiene `intentos_fallidos = 2` y no tiene bloqueo. | `autenticar("auxiliar02", "claveIncorrecta")` | Queda guardado `intentos_fallidos = 3` y `bloqueado_hasta` nulo. Se devuelve `autenticado = false` y `"Credenciales incorrectas"`. |
| Fallo cuando el bloqueo ya terminó | `auxiliar01` tiene `intentos_fallidos = 5` y `bloqueado_hasta = 16:25`. Intenta entrar exactamente a las 16:25 con una contraseña incorrecta. | `autenticar("auxiliar01", "claveIncorrecta")` | `estaBloqueado(ahora)` devuelve `false` porque ya se alcanzó la hora de finalización. Se inicia un nuevo ciclo: queda guardado `intentos_fallidos = 1` y `bloqueado_hasta` nulo. Se devuelve `"Credenciales incorrectas"` (RN-07, CA-08). |
| Error al guardar el estado | `auxiliar01` tiene `intentos_fallidos = 4`. Se simula una falla de PostgreSQL al guardar. | `autenticar("auxiliar01", "claveIncorrecta")` | Se informa un error técnico y no se concede el acceso. No se confirma el bloqueo, y en la base de datos el estado sigue con `intentos_fallidos = 4`. |

---

## 4. Consistencia cruzada y cambios al Entregable 1

### 4.1 Lista de comprobación de consistencia

| Comprobación | Resultado |
|---|---|
| Todos los participantes de los diagramas de secuencia son actores, componentes, clases o sistemas externos definidos en el Entregable 1. | **Cumple.** En CU-03 participan el frontend, el controlador de API y PostgreSQL, que son componentes de la arquitectura del Entregable 1, y las clases `ServicioAutenticacion`, `RepositorioUsuario`, `Usuario`, `RepositorioEstadoAutenticacion` y `EstadoAutenticacion`, que están en el diagrama de clases. El actor "Usuario registrado en el sistema" representa tanto al regente como al auxiliar de farmacia, ya que en el Entregable 1 ambos se autentican y a ambos se les controla el número de intentos fallidos. |
| Todos los mensajes corresponden a una capacidad, operación o contrato. | **Cumple con observación.** Las llamadas entre clases usan operaciones que ya están en el diagrama de clases, con los mismos nombres y parámetros: `autenticar(nombreUsuario, credencial)`, `buscarPorNombre(nombre)`, `buscarEstado(usuarioId)`, `estaBloqueado(ahora)`, `verificarCredenciales(credencial)`, `registrarFallo(ahora)`, `registrarExito()` y `guardarEstado(usuarioId, estado)`. Los mensajes hacia PostgreSQL y las respuestas al frontend describen lo que hace cada componente y no son operaciones nuevas. |
| Todas las entidades o tipos de documento están reflejados en los diagramas de clases, o se explica por qué no aparecen en el modelo de datos. | **Cumple.** Las tablas `usuario`, `rol` y `estado_autenticacion` corresponden a las clases `Usuario`, `Rol` y `EstadoAutenticacion`, y la sección 2.2 muestra cómo cada atributo pasa a su columna. La columna `estado_autenticacion.usuario_id` no aparece como atributo de `EstadoAutenticacion`, porque el vínculo con el usuario lo maneja `RepositorioEstadoAutenticacion` a través de su parámetro `usuarioId`. `ResultadoAutenticacion` no se guarda porque solo comunica el resultado de un intento. `Permiso` no forma parte del modelo de datos de este entregable porque CU-03 no consulta permisos. |
| Cada elemento de información persistente tiene exactamente un propietario autorizado. | **Cumple.** Según la sección 2.3, el módulo de autenticación y autorización es el único propietario de `usuario`, `rol` y `estado_autenticacion`. El controlador de API y el frontend solo reciben el resultado del intento, y los repositorios guardan y consultan los datos sin aplicar las reglas del bloqueo. |
| El contrato coincide con el diagrama de secuencia y con el modelo de datos, manteniendo el mismo comportamiento en las tres representaciones. | **Cumple con observación.** El contrato de `ServicioAutenticacion.autenticar(nombreUsuario, credencial)` sigue el mismo orden que el diagrama: primero revisa el bloqueo, luego verifica la contraseña y guarda el estado antes de responder. Sus resultados coinciden con los valores que el modelo de datos permite en `intentos_fallidos` y `bloqueado_hasta`. Además, el contrato incluye dos casos que el diagrama no dibuja como ramas: un fallo antes del límite, que devuelve `"Credenciales incorrectas"`, y un fallo después de un bloqueo vencido, que inicia un nuevo ciclo. Ambos son coherentes con RN-01, RN-05 y RN-07. |

### 4.2 Cambios realizados al Entregable 1 a partir de este entregable

No fue necesario modificar el diagrama de clases del Entregable 1. Las clases, operaciones y tipos de retorno que usamos en el diagrama de secuencia, el modelo de datos y el contrato de CU-03 son los mismos que ya estaban definidos. Tampoco cambió la decisión A del Entregable 1, documentada en el ADR-0003: este entregable la desarrolla al definir la tabla `estado_autenticacion`.

Lo que este entregable aportó al Entregable 1 son precisiones, no cambios de estructura:

- **Representación en PostgreSQL:** definimos cómo se guardan las clases `Usuario`, `Rol` y `EstadoAutenticacion` en las tablas `usuario`, `rol` y `estado_autenticacion`, usando `snake_case` para las tablas y columnas, según las convenciones del ADR-0004.
- **Vínculo entre el estado y el usuario:** aclaramos que `estado_autenticacion` usa `usuario_id` como clave primaria y foránea, y que la clase `EstadoAutenticacion` no necesita ese atributo porque lo maneja `RepositorioEstadoAutenticacion`.
- **Comportamiento de `registrarFallo(ahora)`:** precisamos qué pasa cuando el bloqueo ya venció y el siguiente intento falla: se inicia un nuevo ciclo con un fallo. La firma de la operación no cambia.
- **Tipo de las fechas:** establecimos que `bloqueadoHasta`, de tipo `Timestamp` en el diagrama de clases, se guarda como `timestamptz` en PostgreSQL.

---

## 5. Preguntas abiertas

* **Usuario que no existe:**
  El contrato de la sección 3 informa un error cuando no se encuentra al usuario. ¿Debe el sistema mostrar en ese caso el mismo mensaje que para una contraseña incorrecta (`"Credenciales incorrectas"`), para no revelar qué nombres de usuario existen en el sistema?

* **Usuario inactivo:**
  SUP-02 supone que los intentos corresponden a usuarios activos, pero no está definido qué debe pasar si una cuenta con `activo = false` intenta autenticarse. ¿Se rechaza antes de revisar el bloqueo? ¿Cuenta como intento fallido?

* **Intentos simultáneos sobre la misma cuenta:**
  Si llegan dos intentos fallidos del mismo usuario casi al mismo tiempo, ambos podrían leer el mismo valor de `intentos_fallidos` y guardar el mismo resultado, de modo que un fallo no quedaría contado. ¿Debemos leer y guardar el estado dentro de una misma transacción, bloqueando la fila de `estado_autenticacion` (por ejemplo, con `SELECT ... FOR UPDATE`)?

* **Bloqueo intencional de usuarios legítimos:**
  Cualquier persona que conozca un nombre de usuario puede hacer cinco intentos fallidos y bloquear esa cuenta durante cinco minutos. En la documentación de RF-03 dejamos el CAPTCHA como una medida por evaluar. ¿Lo incluiremos en la entrega final o queda fuera del alcance?

* **Algoritmo para el hash de la contraseña:**
  El modelo guarda la contraseña como hash en `credencial_hash`, pero todavía no hemos elegido el algoritmo (por ejemplo, bcrypt o Argon2). Esta decisión afecta a `Usuario.verificarCredenciales(credencial)` y a los datos de prueba.

**Pregunta resuelta en esta versión:** en la versión anterior preguntábamos si el bloqueo se quitaría con una tarea programada o si se validaría al momento del intento. Quedó resuelta con RN-05 y la sección 2.4: no se usa ninguna tarea programada, y el sistema compara la hora actual con `bloqueado_hasta` cada vez que el usuario intenta autenticarse.

---

## 6. Opcional — Reflexión sobre el diseño asistido por IA

**Recomendación de la IA (aceptada):**
Al definir el modelo de datos de CU-03, la IA sugirió que PostgreSQL solo aceptara dos combinaciones en `estado_autenticacion`: menos de cinco fallos sin fecha de bloqueo, o cinco fallos con fecha de bloqueo. El objetivo era que la base de datos impidiera guardar estados imposibles, como cinco fallos sin bloqueo, aunque el backend tuviera un error. Revisamos la regla contra todos los flujos (fallo, quinto fallo, intento durante el bloqueo, bloqueo vencido y autenticación exitosa) y como ninguno la viola, la incluimos en las secciones 2.2 y 2.4.

**Recomendación de la IA (modificada):**
La IA también sugirió indicar en la sección 2.3 en qué carpeta y en qué archivo de código vive cada responsabilidad, según la estructura planteada en el ADR-0004. Decidimos no incluirlo por ahora porque es probable que cambiemos esa estructura de carpetas antes de implementar. Dejamos la propiedad de los datos descrita por componentes y clases, que son estables, y conservamos las convenciones de nombres del ADR-0004.

---

## 7. Lista de comprobación de consistencia

- [x] Dos casos de uso del proyecto, cada uno trazable a un caso de uso documentado en los requisitos.
- [x] Cada diagrama de secuencia muestra el flujo principal y al menos un flujo alternativo o de excepción.
- [x] No se inventa ningún comportamiento de negocio: todo lo no especificado se marca como supuesto o pregunta abierta.
- [x] La sección 2.1 explica qué información no se almacena de forma persistente, además de la que sí se almacena.
- [x] El modelo de datos tiene identificadores, relaciones y restricciones, no solamente entidades representadas mediante cajas.
- [x] Cada conjunto principal de información tiene un responsable definido y se indican sus consumidores en la sección 2.3.
- [x] El contrato define entradas, salidas, precondiciones, postcondiciones y resultados de error.
- [x] Los diagramas de secuencia, el modelo de datos y el contrato describen el mismo comportamiento.
- [x] Los diagramas se visualizan correctamente en GitHub o se incluyen imágenes exportadas.

---

## 8. Historial de cambios

| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-08 | El título del diagrama de CU-03 dice «CU-03. Bloquear acceso tras intentos fallidos» en lugar de «CU-03. Autenticación de usuarios». | Es el nombre del caso de uso en `docs/req/` y en `docs/requirements/REQ-RF-03.md`. |
| 2026-12-08 | La «precisión del diseño» sobre el contador después de un bloqueo vencido pasa a citarse como RN-07, verificada por CA-08, en las secciones 2.4, 3 y 4.1. | La precisión se incorporó como regla de negocio en `REQ-RF-03.md`. El comportamiento no cambia. |
| 2026-12-08 | Se agregó `docs/requirements/REQ-RF-03.md` a las entradas del documento. | Las reglas RN-01 a RN-07 que se aplican en la sección 2.4 están en ese archivo. |
| 2026-12-08 | Se separaron con una línea en blanco las tablas y listas de las reglas horizontales que las siguen. | Evita que GitHub muestre mal el final de la sección. |
