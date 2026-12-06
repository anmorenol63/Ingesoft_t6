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
| **Entradas** | `docs/design/01_Diseno_Arquitectonico_y_Detallado.md`, casos de uso documentados en `docs/req/`, requisito funcional RF-02 (bloqueo de lotes de inventario), requisito funcional RF-03 (bloqueo temporal del acceso después de cinco intentos fallidos), diagrama de clases del Entregable 1 y materiales de la Clase 13 sobre diseño de interacción, datos y contratos. |

---

## 1. Comportamiento — Casos de Uso Seleccionados

### CU-03. Autenticación de usuarios — RF-03: Bloqueo temporal del acceso después de cinco intentos fallidos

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

​```mermaid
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
​```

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
| `estado_autenticacion` | Estado de seguridad del acceso de un usuario. | `usuario_id` | Clave primaria y foránea que referencia a un usuario existente; un solo registro por usuario. Se crea junto con el usuario, con `intentos_fallidos = 0` y `bloqueado_hasta` nulo, porque `buscarEstado(usuarioId)` trata la ausencia del registro como un error. `intentos_fallidos` es obligatorio y está entre 0 y 5 (`MAX_INTENTOS_FALLIDOS`). `bloqueado_hasta` es opcional. Combinaciones válidas: menos de cinco fallos y `bloqueado_hasta` nulo, o cinco fallos y `bloqueado_hasta` con valor. |
#### Entidades y restricciones

| Entidad / tipo de documento | Significado en el sistema | Identificador | Restricciones (requeridos, únicos, valores permitidos) |
|---|---|---|---|
| `Producto` | Representa un producto farmacéutico. | `productoId` | Clave primaria obligatoria. `codigo` debe ser obligatorio y único. Deben conservarse los datos generales definidos en el modelo de clases. |
| `Lote` | Representa un lote perteneciente a un producto. | `loteId` | Clave primaria obligatoria. `productoId` debe referenciar un producto existente. `numeroLote`, `fechaVencimiento`, `cantidadDisponible` y `estado` son obligatorios. La cantidad debe ser un entero mayor o igual que cero. El estado solo puede ser `DISPONIBLE` o `BLOQUEADO`. Si está `BLOQUEADO`, deben existir un usuario responsable, un motivo no vacío y una fecha de bloqueo. |
| `MovimientoInventario` | Representa un movimiento realizado sobre un lote. | `movimientoId` | Clave primaria obligatoria. Debe referenciar un lote y un usuario existentes. `cantidad` debe ser un entero positivo para las operaciones de entrada y salida. `tipo` debe corresponder a `ENTRADA`, `SALIDA` o `AJUSTE`, según `TipoMovimiento`. Las reglas específicas de los ajustes deberán definirse antes de implementar esa operación. |
| `Usuario` | Representa a un usuario registrado en el sistema. | `usuarioId` | Clave primaria obligatoria. `nombreUsuario` debe ser obligatorio y único. `credencialHash` es obligatorio y no debe contener la contraseña en texto plano. `rolId` debe referenciar un rol existente. `activo` indica si la cuenta está habilitada. |
| `Rol` | Representa un conjunto de permisos asignado a los usuarios. | `rolId` | Clave primaria obligatoria. Debe tener un nombre obligatorio y no vacío. |
| `Permiso` | Representa una acción que puede autorizarse dentro del sistema. | `permisoId` | Clave primaria obligatoria. El nombre del permiso debe ser obligatorio y único. `BLOQUEAR_LOTE` identifica el permiso utilizado en CU-02. |
| `RolPermiso` | Representa la asignación de un permiso a un rol. | `rolId` y `permisoId` | Ambos campos son obligatorios y deben referenciar registros existentes. Forman una clave primaria compuesta que impide repetir la misma asignación. |
| `EstadoAutenticacion` | Representa el estado de seguridad asociado a un usuario. | `usuarioId` | Clave primaria y foránea que referencia a un usuario existente. `intentosFallidos` es obligatorio, comienza en cero y se mantiene entre cero y cinco. `bloqueadoHasta` puede ser nulo. El backend establece el bloqueo de cinco minutos al registrar el quinto fallo consecutivo y no incrementa el contador durante un bloqueo vigente. |

### 2.3 Propiedad de los datos

La propiedad indica qué componente controla las reglas de modificación de la información. Los repositorios proporcionan acceso a la persistencia, pero no sustituyen las responsabilidades de los módulos funcionales.

| Información | Propietario autorizado (componente responsable de mantenerla) | Consumido por (lo utiliza sin ser propietario) | Acceso a través de |
|---|---|---|---|
| Datos de los usuarios | Módulo de autenticación y autorización | Módulos de productos, lotes y control de inventario, cuando necesitan identificar o autorizar al usuario | `ServicioAutenticacion` utiliza `RepositorioUsuario` para recuperar al usuario. La comprobación de credenciales se delega en `Usuario.verificarCredenciales(credencial)`. |
| Roles y permisos | Módulo de autenticación y autorización | Módulos de productos, lotes y control de inventario | `ServicioAutenticacion.autorizar(usuario, permiso)`, que utiliza `Usuario.tienePermiso(permiso)`. |
| Estado de autenticación | Módulo de autenticación y autorización | Controlador de API y frontend, que reciben el resultado de la autenticación | `ServicioAutenticacion` consulta y guarda el estado mediante `RepositorioEstadoAutenticacion`. La API y el frontend reciben el resultado necesario para informar al usuario, sin administrar directamente el contador ni el bloqueo. |
| Datos de los productos | Módulo de productos | Frontend y funcionalidades que necesitan identificar los productos asociados a los lotes | `ServicioProducto`, mediante `RepositorioProducto`. |
| Datos y estado de los lotes | Módulo de lotes, para la consulta y el bloqueo; módulo de control de inventario, para modificar cantidades mediante movimientos | Frontend y funcionalidades de inventario que necesitan comprobar las condiciones del lote | `ServicioLote` consulta y bloquea lotes mediante `RepositorioLote`. `ServicioInventario` valida y actualiza las cantidades mediante las colaboraciones y los repositorios definidos en el Entregable 1. |
| Motivo y fecha de bloqueo del lote | Módulo de lotes | Frontend y componentes autorizados que consulten la información del lote | `ServicioLote.consultarLote(loteId)` y `ServicioLote.consultarLotes(productoId)`, mediante `RepositorioLote`. |
| Usuario asociado al bloqueo del lote | Módulo de lotes, como parte de los datos del bloqueo | Frontend y componentes autorizados que necesiten identificar al responsable | `ServicioLote` conserva la relación con `Usuario` al ejecutar el bloqueo y la persiste mediante `RepositorioLote`. |
| Movimientos de inventario | Módulo de control de inventario | Funcionalidades autorizadas de seguimiento del inventario | `ServicioInventario` registra los movimientos mediante `RepositorioMovimiento.guardar(movimiento)`. El modelo actual no define una operación de consulta del historial en este repositorio. |

### 2.4 Reglas de negocio e invariantes aplicadas a los datos

Para completar el comportamiento posterior al vencimiento del bloqueo de autenticación, este diseño incorpora una regla de reinicio del ciclo de intentos. Esta precisión deberá mantenerse también en la documentación de RF-03.

| Regla de negocio o invariante | Dónde se aplica (lógica del componente, restricción de datos o ambas) | Cómo se aplica |
|---|---|---|
| Un lote debe estar asociado a un producto existente. | Ambas | La lógica que registra o modifica la asociación debe respetar esta condición y PostgreSQL la garantiza mediante la clave foránea `productoId`. |
| El estado de un lote solo puede ser `DISPONIBLE` o `BLOQUEADO`. | Ambas | `Lote` utiliza los valores de `EstadoLote` y PostgreSQL aplica una restricción que impide almacenar otros valores. |
| Las unidades de un lote bloqueado no pueden utilizarse para registrar una salida de inventario. | Lógica del componente | `ServicioInventario` comprueba el estado mediante `Lote.estaBloqueado()` y valida las condiciones de salida antes de descontar unidades o registrar el movimiento. Esta comprobación corresponde al proceso de registrar una salida, no a una rama adicional de CU-02. |
| El bloqueo de un lote debe conservar el motivo, la fecha y el usuario responsable. | Ambas | `ServicioLote` invoca `Lote.bloquear(usuario, motivo)` y guarda el resultado mediante `RepositorioLote.guardar(lote)`. La base de datos exige los datos del bloqueo cuando el estado es `BLOQUEADO` y valida la referencia `bloqueadoPorUsuarioId`. |
| El estado bloqueado debe conservarse después de guardar y consultar nuevamente el lote. | Lógica del componente y persistencia | El estado se almacena en PostgreSQL y las consultas posteriores recuperan `BLOQUEADO`. El alcance actual no contempla una operación de desbloqueo. |
| Solo un usuario con el permiso `BLOQUEAR_LOTE` puede bloquear un lote. | Lógica del componente | `ServicioLote` solicita `ServicioAutenticacion.autorizar(usuario, "BLOQUEAR_LOTE")` antes de invocar `Lote.bloquear(usuario, motivo)`. Si la autorización falla, no modifica ni guarda el lote. |
| Bloquear un lote no modifica su cantidad disponible ni genera un movimiento de inventario. | Lógica del componente | `Lote.bloquear(usuario, motivo)` modifica los datos del bloqueo. No descuenta unidades ni invoca el registro de movimientos. |
| La cantidad disponible de un lote no puede ser negativa. | Ambas | `ServicioInventario` valida las cantidades y las existencias. PostgreSQL aplica una restricción que impide almacenar una cantidad negativa. |
| Una salida debe respetar el bloqueo y la cantidad disponible del lote. | Lógica del componente y persistencia | `ServicioInventario` vuelve a comprobar las condiciones del lote dentro de la transacción antes de actualizarlo. El descuento de unidades y el registro del movimiento se confirman juntos; si falla alguno, se revierten los cambios de la transacción. |
| Las asignaciones de permisos deben referenciar roles y permisos existentes y no repetirse. | Ambas | La gestión de asignaciones debe validar sus referencias. PostgreSQL utiliza claves foráneas y una clave primaria compuesta en `RolPermiso`. La autorización consulta los permisos asignados; no crea esas asignaciones. |
| El quinto intento fallido consecutivo debe bloquear el acceso durante cinco minutos. | Lógica del componente y persistencia | `EstadoAutenticacion.registrarFallo(ahora)` incrementa `intentosFallidos` y, al llegar a cinco, establece `bloqueadoHasta = ahora + 5 minutos`. `ServicioAutenticacion` guarda el estado mediante `RepositorioEstadoAutenticacion` antes de confirmar el bloqueo. |
| Un bloqueo vigente impide volver a validar las credenciales. | Lógica del componente | `ServicioAutenticacion` consulta `EstadoAutenticacion.estaBloqueado(ahora)` antes de llamar a `Usuario.verificarCredenciales(credencial)`. Si devuelve `true`, rechaza el intento sin incrementar el contador ni prolongar `bloqueadoHasta`. |
| Una autenticación exitosa reinicia el contador de intentos fallidos. | Lógica del componente y persistencia | `EstadoAutenticacion.registrarExito()` establece `intentosFallidos` en cero y limpia `bloqueadoHasta`. El servicio guarda el estado actualizado antes de devolver el resultado exitoso. |
| El bloqueo deja de estar vigente cuando se alcanza su fecha de finalización. | Lógica del componente | `estaBloqueado(ahora)` devuelve `true` únicamente cuando existe `bloqueadoHasta` y `ahora` es anterior a esa fecha. Si la fecha ya se alcanzó, permite evaluar un nuevo intento. No es necesario borrar el registro ni ejecutar una tarea periódica para comprobar el vencimiento. |
| Después de vencer un bloqueo, el siguiente intento inicia un nuevo ciclo de conteo. | Lógica del componente y persistencia | Como precisión de este diseño, si el siguiente intento falla, `registrarFallo(ahora)` reconoce el bloqueo vencido, reinicia el ciclo y registra ese intento como el primer fallo, dejando `intentosFallidos = 1` y sin bloqueo vigente. Si el intento tiene éxito, `registrarExito()` reinicia el estado. El servicio persiste el resultado. |
| El contador y el bloqueo se controlan en el backend y se conservan entre reinicios del servidor. | Lógica del componente y persistencia | El servidor calcula el tiempo y administra el estado. `RepositorioEstadoAutenticacion` guarda y recupera `intentosFallidos` y `bloqueadoHasta` en PostgreSQL, conforme a ADR-0003. |
| Un error de persistencia no debe permitir omitir el control de autenticación. | Lógica del componente y persistencia | Si no puede consultarse o guardarse el estado necesario para completar la autenticación, el sistema informa el error y no concede el acceso. Este escenario técnico se mantiene como obligación de ADR-0003, aunque no se desarrolle entre los tres escenarios seleccionados de CU-03. |
| Los datos de productos, lotes, usuarios y movimientos deben mantener relaciones consistentes. | Ambas | Los servicios validan las operaciones y PostgreSQL aplica claves foráneas y transacciones. Los cambios relacionados se confirman de forma conjunta cuando la operación lo requiere. |

---

## 3. Contrato de interfaz

Se selecciona la operación de bloqueo de lotes porque implementa el cambio de estado definido en RF-02 y conserva la información necesaria para identificar el bloqueo y a su responsable.

La restricción de salida se hace efectiva cuando `ServicioInventario` comprueba el estado del lote antes de registrar una salida. La operación de bloqueo no registra una salida ni modifica las existencias.

**Interacción seleccionada (del diagrama de CU-02, mensaje `bloquearLote(loteId, usuario, motivo)`):**

`Controlador de API → ServicioLote: bloquearLote(loteId, usuario, motivo)`

| Elemento | Especificación |
|---|---|
| **Operación y propósito** | `ServicioLote.bloquearLote(loteId: Integer, usuario: Usuario, motivo: String): Lote` solicita el bloqueo de un lote. El servicio comprueba el permiso `BLOQUEAR_LOTE`, recupera el lote, invoca `Lote.bloquear(usuario, motivo)` y guarda el cambio mediante `RepositorioLote.guardar(lote)`. El flujo principal termina con el bloqueo persistido y su confirmación. |
| **Entrada (parámetros y tipos)** | `loteId: Integer`: identificador del lote que se desea bloquear.<br>`usuario: Usuario`: objeto que representa al usuario autenticado y que el controlador obtiene del contexto de autenticación; no se acepta como prueba de identidad un usuario enviado libremente por el frontend.<br>`motivo: String`: motivo del bloqueo, obligatorio y no vacío. |
| **Salida (resultado exitoso y estructura de datos)** | Devuelve un objeto `Lote` con `estado = BLOQUEADO`, `motivoBloqueo`, `fechaBloqueo` y la relación con el usuario responsable. En PostgreSQL, esta relación se representa mediante `bloqueadoPorUsuarioId`. Conserva el identificador, producto, número de lote, vencimiento y cantidad disponible. El servicio devuelve el resultado exitoso únicamente después de confirmar el almacenamiento. El controlador presenta al frontend los datos necesarios, sin exponer `credencialHash`. |
| **Precondiciones (qué debe cumplir quien invoca la operación)** | El usuario debe estar autenticado y ser identificado por el controlador. Deben proporcionarse un `loteId` válido y un motivo no vacío. La autorización y la existencia actual del lote se comprueban en el servicio como condiciones para completar la operación. En los tres escenarios seleccionados del diagrama se presupone que el lote existe; el contrato también contempla que una invocación pueda referenciar un lote inexistente. |
| **Postcondiciones (qué se garantiza si la operación termina correctamente)** | El lote queda persistido en estado `BLOQUEADO`, con el motivo, la fecha y la referencia al usuario responsable. Una consulta posterior recupera el estado bloqueado. Mientras permanezca así, `ServicioInventario` debe rechazar las salidas de ese lote. El bloqueo no modifica por sí mismo `cantidadDisponible` ni crea un movimiento de inventario. |
| **Resultados de fallo (cada fallo y estado posterior)** | **Usuario sin permiso — flujo alternativo representado:** se rechaza la solicitud antes de modificar el lote; no se guardan cambios.<br>**Lote inexistente — validación adicional del contrato:** se informa que no se encontró el lote; no se modifica ningún lote. Este caso no se desarrolla como una cuarta rama del diagrama seleccionado.<br>**Error de persistencia — excepción representada:** se informa que no fue posible completar el bloqueo y no se devuelve un resultado exitoso. La escritura de los datos del bloqueo debe ser atómica, sin cambios parcialmente confirmados. Si se modificó un objeto en memoria antes del error, no debe reutilizarse como si el bloqueo estuviera confirmado en PostgreSQL. |
| **Invariantes y efectos secundarios (qué debe mantenerse y qué puede cambiar)** | El estado solo puede tomar valores de `EstadoLote`: `DISPONIBLE` o `BLOQUEADO`. Solo un usuario autorizado puede ejecutar el bloqueo. Se conservan el motivo, la fecha y el usuario responsable. No cambian el producto asociado, el número de lote, la fecha de vencimiento ni la cantidad disponible. No se registra una salida. Las operaciones de salida deben comprobar el bloqueo antes de modificar el inventario. Los errores se comunican por el mecanismo de excepciones de la implementación; no se sustituyen por un objeto `Lote` que aparente éxito. |

### Ejemplos verificables

Los ejemplos de bloqueo exitoso, usuario sin permiso y error de persistencia corresponden a los tres escenarios del diagrama. El ejemplo de lote inexistente verifica una validación adicional del contrato de la operación.

| Caso | Estado previo | Solicitud | Resultado esperado |
|---|---|---|---|
| Bloqueo exitoso | El lote `15` existe, está `DISPONIBLE` y el usuario autenticado tiene el permiso `BLOQUEAR_LOTE`. | `bloquearLote(15, usuarioRegente, "Lote en revisión")` | Devuelve el lote en estado `BLOQUEADO` después de guardar el motivo, la fecha y la referencia al usuario responsable. Una consulta posterior muestra el bloqueo. La cantidad disponible permanece igual y no se crea un movimiento de inventario. |
| Usuario sin permiso | El lote `15` existe y está `DISPONIBLE`, pero el usuario autenticado no tiene `BLOQUEAR_LOTE`. | `bloquearLote(15, usuarioSinPermiso, "Lote en revisión")` | Se rechaza la solicitud por falta de autorización. No se invoca el bloqueo del lote ni se guardan cambios. |
| Lote inexistente | El usuario está autenticado y autorizado, pero no existe un lote con identificador `9999`. | `bloquearLote(9999, usuarioRegente, "Lote en revisión")` | Se informa que el lote no fue encontrado. No se invoca `Lote.bloquear(...)` ni se guarda ningún lote. Es una validación del contrato fuera de los tres escenarios seleccionados. |
| Error de persistencia | El lote `15` existe y está `DISPONIBLE`; el usuario está autorizado. Se simula un fallo de escritura que impide confirmar el almacenamiento. | `bloquearLote(15, usuarioRegente, "Lote en revisión")` | Se informa que no fue posible completar el bloqueo y no se devuelve un resultado exitoso. La escritura fallida no deja datos de bloqueo parcialmente confirmados. El objeto modificado en memoria se descarta o se recarga antes de volver a utilizarlo. |

---

### Contratos de interfaz — CU-03: Autenticación de usuarios

Estos contratos corresponden a las operaciones utilizadas en el diagrama de secuencia de CU-03 y mantienen los nombres, parámetros y tipos de retorno del diagrama de clases actualizado.

Se conservan los tres escenarios seleccionados: bloqueo después del quinto fallo consecutivo, autenticación exitosa e intento durante un bloqueo vigente. Los errores técnicos se documentan como condiciones de fallo de las operaciones, sin añadir ramas al diagrama.

#### 1. ServicioAutenticacion.autenticar

**Interacción:** `Controlador de API → ServicioAutenticacion`

**Firma:** `autenticar(nombreUsuario: String, credencial: String): ResultadoAutenticacion`

| Elemento | Especificación |
|---|---|
| **Propósito** | Coordinar la autenticación, comprobar el bloqueo y gestionar los intentos fallidos conforme a RF-03. |
| **Entrada** | `nombreUsuario: String`: nombre del usuario que intenta autenticarse.<br>`credencial: String`: contraseña ingresada. |
| **Salida** | Un objeto `ResultadoAutenticacion` con `autenticado: Boolean`, `mensaje: String` y una referencia opcional a `usuario: Usuario`. |
| **Precondiciones** | Se proporcionan los parámetros con los tipos indicados. Los escenarios seleccionados corresponden a un usuario registrado y activo, con un estado de autenticación asociado. |
| **Postcondiciones** | **Principal:** si existen cuatro fallos consecutivos previos y la contraseña es incorrecta, se registra el quinto fallo, se guarda el bloqueo de cinco minutos y se devuelve `autenticado=false`, mensaje de bloqueo y `usuario=null`.<br>**Alternativo:** si no existe bloqueo vigente y la contraseña es correcta, se reinicia el contador, se limpia el bloqueo, se guarda el estado y se devuelve `autenticado=true`, mensaje de éxito y el usuario autenticado.<br>**Excepción del caso de uso:** si existe un bloqueo vigente, se devuelve `autenticado=false`, mensaje de bloqueo y `usuario=null`, sin verificar nuevamente la contraseña ni modificar el estado. |
| **Resultados de fallo** | Si no puede recuperarse o guardarse la información necesaria, se comunica un error técnico al controlador y no se concede el acceso. Un resultado de bloqueo o contraseña incorrecta es un rechazo previsto de autenticación, no un error de almacenamiento. |
| **Invariantes y efectos secundarios** | El bloqueo se comprueba antes de verificar la contraseña. El contador y el tiempo se controlan en el backend. No se confirma una autenticación exitosa ni un nuevo bloqueo antes de guardar el estado correspondiente. No se modifica el inventario. La respuesta enviada al frontend no debe exponer `credencialHash`. |

#### 2. RepositorioUsuario.buscarPorNombre

**Interacción:** `ServicioAutenticacion → RepositorioUsuario`

**Firma:** `buscarPorNombre(nombre: String): Usuario`

| Elemento | Especificación |
|---|---|
| **Propósito** | Recuperar al usuario correspondiente al nombre ingresado. |
| **Entrada** | `nombre: String`: nombre de usuario que se buscará. El servicio proporciona el valor recibido como `nombreUsuario`. |
| **Salida** | El objeto `Usuario` correspondiente. |
| **Precondiciones** | Se proporciona un nombre de usuario válido para la consulta. En los escenarios seleccionados, la cuenta existe y está activa. |
| **Postcondiciones** | Se obtiene el usuario con los datos necesarios para verificar la credencial y consultar su estado de autenticación. No se modifican sus datos. |
| **Resultados de fallo** | Si falla la consulta, se comunica el error al servicio. Como decisión de este contrato, una búsqueda sin coincidencia comunica un error de usuario no encontrado, sin cambiar el retorno exitoso `Usuario`. Ese caso queda fuera de los tres escenarios seleccionados. |
| **Invariantes y efectos secundarios** | La consulta no verifica la contraseña, no incrementa intentos y no concede acceso. El objeto recuperado se utiliza internamente y su hash no se envía al frontend. |

#### 3. RepositorioEstadoAutenticacion.buscarEstado

**Interacción:** `ServicioAutenticacion → RepositorioEstadoAutenticacion`

**Firma:** `buscarEstado(usuarioId: Integer): EstadoAutenticacion`

| Elemento | Especificación |
|---|---|
| **Propósito** | Recuperar el contador de fallos y la fecha de finalización del bloqueo del usuario. |
| **Entrada** | `usuarioId: Integer`: identificador del usuario recuperado previamente. |
| **Salida** | Un objeto `EstadoAutenticacion` con `intentosFallidos` y `bloqueadoHasta`. |
| **Precondiciones** | El identificador corresponde a un usuario existente. El modelo de datos establece un registro de estado por usuario. |
| **Postcondiciones** | Se devuelve el estado almacenado del usuario solicitado, sin modificarlo. |
| **Resultados de fallo** | Si no puede consultarse PostgreSQL o falta el registro de estado esperado, se comunica el error al servicio. No se interpreta la falta de información como ausencia de bloqueo. |
| **Invariantes y efectos secundarios** | No reinicia el contador, no modifica fechas y no determina por sí mismo si el bloqueo continúa vigente. Esa comprobación corresponde a `estaBloqueado(ahora)`. |

#### 4. EstadoAutenticacion.estaBloqueado

**Interacción:** `ServicioAutenticacion → EstadoAutenticacion`

**Firma:** `estaBloqueado(ahora: Timestamp): Boolean`

| Elemento | Especificación |
|---|---|
| **Propósito** | Comprobar si el bloqueo temporal continúa vigente. |
| **Entrada** | `ahora: Timestamp`: fecha y hora actual proporcionada por el backend. |
| **Salida** | `true` si existe `bloqueadoHasta` y `ahora` es anterior a esa fecha; `false` si no existe fecha de bloqueo o ya se alcanzó su finalización. |
| **Precondiciones** | El estado fue recuperado y la hora proporcionada es válida y comparable con `bloqueadoHasta`. |
| **Postcondiciones** | Se informa si el usuario sigue bloqueado en el instante consultado. Al alcanzar exactamente la fecha de finalización, devuelve `false`. |
| **Resultados de fallo** | Una hora inválida o un estado que no pueda evaluarse se comunica como error al servicio; no se devuelve `false` para ocultar el problema. |
| **Invariantes y efectos secundarios** | Es una consulta: no incrementa ni reinicia intentos, no cambia `bloqueadoHasta` y no accede a PostgreSQL. |

#### 5. Usuario.verificarCredenciales

**Interacción:** `ServicioAutenticacion → Usuario`

**Firma:** `verificarCredenciales(credencial: String): Boolean`

| Elemento | Especificación |
|---|---|
| **Propósito** | Comprobar si la contraseña recibida corresponde al usuario. |
| **Entrada** | `credencial: String`: contraseña ingresada durante el intento de autenticación. |
| **Salida** | `true` si la contraseña corresponde al hash almacenado; `false` si no corresponde. |
| **Precondiciones** | El objeto Usuario dispone de un `credencialHash` válido. En CU-03, el servicio ya comprobó que no existe un bloqueo vigente. |
| **Postcondiciones** | Se obtiene el resultado de la comprobación mediante el mecanismo de verificación de contraseñas elegido. |
| **Resultados de fallo** | Una contraseña incorrecta devuelve `false`. Un fallo técnico que impida verificarla se comunica como error al servicio. |
| **Invariantes y efectos secundarios** | No modifica al usuario, no registra intentos y no concede acceso. No guarda la contraseña recibida ni expone el hash. |

#### 6. EstadoAutenticacion.registrarFallo

**Interacción:** `ServicioAutenticacion → EstadoAutenticacion`

**Firma:** `registrarFallo(ahora: Timestamp): Boolean`

| Elemento | Especificación |
|---|---|
| **Propósito** | Registrar un intento fallido y establecer el bloqueo cuando se alcanza el quinto fallo consecutivo. |
| **Entrada** | `ahora: Timestamp`: fecha y hora del intento, obtenida por el backend. |
| **Salida** | `true` si el estado queda bloqueado después de registrar el fallo; `false` si todavía no corresponde aplicar el bloqueo. |
| **Precondiciones** | La credencial ya se verificó y es incorrecta. No existe un bloqueo vigente. La fecha y hora son válidas. |
| **Postcondiciones** | Se incrementa `intentosFallidos`. Al llegar a cinco, se establece `bloqueadoHasta = ahora + 5 minutos` y se devuelve `true`. Si el contador permanece por debajo de cinco, se devuelve `false`. Conforme a la regla de reinicio definida en la sección 2.4, si había un bloqueo vencido, se inicia un nuevo ciclo con un fallo y se limpia la fecha anterior. |
| **Resultados de fallo** | Si se invoca durante un bloqueo vigente o con datos inválidos, se comunica el incumplimiento sin modificar el estado. `false` no representa un error: indica que el usuario todavía no queda bloqueado. |
| **Invariantes y efectos secundarios** | Modifica únicamente el objeto en memoria. No guarda en PostgreSQL ni modifica al usuario. El servicio debe persistir el estado antes de comunicar el resultado definitivo del intento. |

#### 7. EstadoAutenticacion.registrarExito

**Interacción:** `ServicioAutenticacion → EstadoAutenticacion`

**Firma:** `registrarExito(): void`

| Elemento | Especificación |
|---|---|
| **Propósito** | Reiniciar el estado de intentos fallidos después de verificar una contraseña correcta. |
| **Entrada** | No recibe parámetros. |
| **Salida** | `void`: no devuelve un valor. |
| **Precondiciones** | El servicio comprobó que no existe un bloqueo vigente y que la credencial es correcta. |
| **Postcondiciones** | `intentosFallidos` queda en cero y `bloqueadoHasta` queda sin valor. |
| **Resultados de fallo** | Si no se cumplen las condiciones para registrar el éxito, se comunica el error sin aplicar el reinicio. |
| **Invariantes y efectos secundarios** | Actualiza el objeto en memoria. No guarda en PostgreSQL ni concede acceso por sí mismo. El servicio debe guardar el estado antes de confirmar la autenticación exitosa. |

#### 8. RepositorioEstadoAutenticacion.guardarEstado

**Interacción:** `ServicioAutenticacion → RepositorioEstadoAutenticacion`

**Firma:** `guardarEstado(usuarioId: Integer, estado: EstadoAutenticacion): EstadoAutenticacion`

| Elemento | Especificación |
|---|---|
| **Propósito** | Guardar el estado de autenticación del usuario para conservarlo entre solicitudes y reinicios del servidor. |
| **Entrada** | `usuarioId: Integer`: identificador del usuario.<br>`estado: EstadoAutenticacion`: estado que contiene el contador y la fecha de finalización del bloqueo que deben guardarse. |
| **Salida** | Un objeto `EstadoAutenticacion` que representa el estado guardado correctamente. |
| **Precondiciones** | El usuario existe, el objeto de estado es válido y corresponde al usuario indicado. El contador y la fecha respetan las reglas de autenticación definidas. |
| **Postcondiciones** | `intentosFallidos` y `bloqueadoHasta` quedan almacenados conjuntamente en PostgreSQL. El objeto devuelto refleja los datos guardados. |
| **Resultados de fallo** | Si no puede completarse el almacenamiento, se comunica el error al servicio y no se devuelve un estado como si el guardado hubiera terminado correctamente. No se permiten actualizaciones parciales del contador y la fecha. |
| **Invariantes y efectos secundarios** | No valida contraseñas ni recalcula el bloqueo: persiste el estado recibido. No modifica otros usuarios. Su retorno confirma el almacenamiento, no que el acceso esté permitido. |

### Ejemplos verificables — CU-03

Los nombres de usuario y las credenciales de los ejemplos son datos ficticios de prueba. Se supone que cada cuenta existe, está activa y dispone de su estado de autenticación.

| Caso | Estado previo | Solicitud | Resultado esperado |
|---|---|---|---|
| **Principal: quinto fallo consecutivo** | El auxiliar tiene cuatro fallos y no existe bloqueo vigente. El servidor registra el intento a las 16:20. | `autenticar("auxiliar01", "claveIncorrecta")` | `verificarCredenciales(...)` devuelve `false`. `registrarFallo(ahora)` aumenta el contador a cinco, establece el bloqueo hasta las 16:25 y devuelve `true`. Se guarda el estado y se devuelve `ResultadoAutenticacion` con `autenticado=false`, mensaje de bloqueo y `usuario=null`. |
| **Alternativo: autenticación exitosa** | El regente tiene tres fallos y no existe bloqueo vigente. | `autenticar("regente01", "claveCorrecta")` | `verificarCredenciales(...)` devuelve `true`. `registrarExito()` reinicia el contador y limpia el bloqueo. Después del guardado, se devuelve `autenticado=true`, mensaje de éxito y el usuario autenticado. |
| **Excepción: intento durante el bloqueo** | El auxiliar está bloqueado hasta las 16:25 e intenta autenticarse a las 16:22. | `autenticar("auxiliar01", "claveIngresada")` | `estaBloqueado(ahora)` devuelve `true`. No se llama a `verificarCredenciales`, `registrarFallo`, `registrarExito` ni `guardarEstado`. Se devuelve `autenticado=false`, mensaje de bloqueo vigente y `usuario=null`. El bloqueo sigue terminando a las 16:25. |

---

---

## 4. Consistencia cruzada y cambios al Entregable 1

### 4.1 Lista de comprobación de consistencia

| Comprobación                                                                                                                                  | Resultado                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Todos los participantes de los diagramas de secuencia son actores, componentes, clases o sistemas externos definidos en el Entregable 1.      | **Cumple.** Los participantes de CU-02 y CU-03 corresponden a actores, componentes, clases y sistemas identificados en la arquitectura y el diagrama de clases, como `ServicioLote`, `ServicioAutenticacion`, `RepositorioLote`, `RepositorioUsuario`, `EstadoAutenticacion`, `Usuario`, `Lote`, el frontend, el controlador de API y PostgreSQL.                                                                                                                                 |
| Todos los mensajes corresponden a una capacidad, operación o contrato.                                                                        | **Cumple con observación.** Las llamadas principales utilizan las operaciones definidas en el diseño, como `autenticar(...)`, `buscarEstado(...)`, `bloquearLote(...)`, `bloquear(...)` y `guardar(...)`. Los mensajes de respuesta y error describen el comportamiento de los componentes y no representan necesariamente operaciones nuevas.                                                                                                                                    |
| Todas las entidades o tipos de documento están reflejados en los diagramas de clases, o se explica por qué no aparecen en el modelo de datos. | **Cumple.** Las entidades persistentes principales están representadas en el modelo relacional. `ResultadoAutenticacion` no se persiste como entidad independiente porque representa el resultado de una operación. `EstadoLote` y `TipoMovimiento` se representan mediante los valores permitidos de los atributos `estado` y `tipo`. La tabla `ROL_PERMISO` representa la relación entre roles y permisos en el modelo relacional, sin requerir una clase de dominio adicional. |
| Cada elemento de información persistente tiene exactamente un propietario autorizado.                                                         | **Cumple.** La sección 2.3 asigna la responsabilidad de mantener cada conjunto de datos a un único módulo: autenticación y autorización, productos, lotes o control de inventario. Los demás componentes acceden a la información mediante los servicios correspondientes.                                                                                                                                                                                                        |
| El contrato coincide con el diagrama de secuencia y con el modelo de datos, manteniendo el mismo comportamiento en las tres representaciones. | **Cumple con observación.** El contrato de `ServicioLote.bloquearLote(loteId, usuario, motivo)` coincide con el flujo de bloqueo del CU-02 y con el modelo relacional actualizado. La relación con el usuario que realizó el bloqueo se representa mediante `bloqueadoPorUsuarioId`.                                     |

### 4.2 Cambios realizados al Entregable 1 a partir de este entregable

No se han realizado modificaciones directas al diagrama de clases del Entregable 1 ni se han añadido nuevas operaciones a sus clases. Este entregable permitió precisar el comportamiento de los casos de uso, los contratos entre componentes y la representación relacional de la información.

Los principales ajustes y precisiones son los siguientes:

- **Comportamiento de RF-02:** se detallaron la verificación de permisos, la consulta del lote, la actualización a estado `BLOQUEADO`, la persistencia y la consulta posterior para verificar que el estado se mantenga.
- **Representación relacional del bloqueo:** se incorporó `bloqueadoPorUsuarioId` en `LOTE` para representar la asociación existente entre `Lote` y `Usuario` que identifica quién realizó el bloqueo. También se incorporó la tabla intermedia `ROL_PERMISO` para representar la relación entre roles y permisos.
- **Comportamiento de RF-03:** se documentaron la verificación de credenciales, el control de intentos fallidos, el bloqueo temporal de cinco minutos, el reinicio del contador después de una autenticación exitosa y la persistencia del estado de autenticación.
- **Propiedad de los datos:** se precisó qué módulo mantiene cada conjunto de información y cómo acceden los demás componentes mediante los servicios correspondientes.
- **Reglas de integridad:** se especificaron las condiciones que deben respetarse, especialmente la prohibición de registrar salidas de lotes bloqueados y la conservación del estado de autenticación.


---
## 5. Preguntas abiertas

* **Concurrencia en salidas de inventario:** 
  Aunque definimos que el descuento de unidades y el registro del movimiento se harán en una misma transacción de base de datos, ¿qué estrategia exacta de bloqueo a nivel de fila (por ejemplo, *bloqueo pesimista* o *bloqueo optimista*) usaremos en PostgreSQL para evitar errores si dos usuarios intentan sacar unidades del mismo lote exactamente al mismo tiempo?

* **Desbloqueo automático de usuarios:** 
  El modelo establece que guardaremos la fecha `bloqueoHasta` en PostgreSQL. ¿El sistema quitará este bloqueo automáticamente pasados los 5 minutos (usando un proceso en segundo plano o *tarea programada*), o simplemente validará el tiempo de forma dinámica cuando el usuario intente iniciar sesión de nuevo?

* **Auditoría estricta de bloqueos de lotes:** 
  Actualmente guardamos el `motivoBloqueo` y la `fechaBloqueo` directamente en la entidad `LOTE`. ¿Será necesario, por normativas farmacéuticas, crear una tabla adicional (ej. `HISTORIAL_BLOQUEO`) para tener un registro inmutable de quién y cuándo bloqueó o desbloqueó un lote en el tiempo?

---

## 6. Opcional — Reflexión sobre el diseño asistido por IA

**Recomendación de la IA:** 
Al diseñar el módulo de control de inventario, la IA sugirió implementar un patrón de "Bloqueo Optimista" (*bloqueo optimista*) agregando un campo de versión a la tabla `LOTE`. El objetivo era rechazar una salida si otro usuario modificaba la cantidad del lote un instante antes.

**Decisión del equipo (Modificada/Rechazada):** 
Decidimos **no aplicar** esa recomendación y optar por un control basado en transacciones de base de datos estrictas. Tal como documentamos, "el descuento y el registro del movimiento deben ejecutarse en una misma transacción". Consideramos que un bloqueo pesimista directo en PostgreSQL es más seguro para este dominio. Esto nos evita complejizar el código del backend con reintentos, asegurando la integridad del inventario de forma más directa y centralizada.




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
