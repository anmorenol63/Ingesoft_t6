# RF-03. Bloqueo temporal de acceso por intentos fallidos.

> **Nota:** este documento corresponde a la primera versión de RF-03. La especificación completa, con reglas de negocio, restricciones, riesgos y trazabilidad, está en [`docs/requirements/REQ-RF-03.md`](../requirements/REQ-RF-03.md). Los cambios hechos a este archivo para mantenerlo consistente con esa versión se describen en la sección 8.
>
> **Regla de mantenimiento:** la historia de usuario, los criterios de aceptación y el caso de uso deben coincidir en ambos documentos. Todo cambio en ellos se hace en los dos archivos a la vez. Las reglas de negocio, restricciones, riesgos y trazabilidad se mantienen solo en `REQ-RF-03.md`.

## 1. Requisito funcional

**Código:** RF-03. 
**Nombre:** Bloqueo temporal de acceso por intentos fallidos.

### Descripción

El sistema debe bloquear temporalmente el acceso de un usuario durante 5 minutos después de cinco intentos consecutivos de autenticación fallidos.

---

## 2. Historia de usuario

### HU-04. Bloquear acceso tras intentos fallidos — Usuario

**Quién:** Usuario del sistema.

**Qué:** quiero que mi acceso sea bloqueado temporalmente durante cinco (5) minutos después de cinco (5) intentos consecutivos de autenticación fallidos.

**Por qué:** Para proteger mi cuenta ante múltiples intentos de acceso no autorizados.

### Historia de usuario

Como usuario del sistema, quiero que mi acceso sea bloqueado temporalmente durante cinco (5) minutos después de cinco (5) intentos consecutivos de autenticación fallidos, para proteger mi cuenta ante múltiples intentos de acceso no autorizados.

---

## 3. Criterios de aceptación

### CA-01. Bloqueo después de cinco intentos fallidos

Dado que un usuario intenta autenticarse en el sistema, cuando registra cinco intentos consecutivos de autenticación fallidos, entonces el sistema deberá bloquear temporalmente su acceso durante cinco (5) minutos.

### CA-02. Duración del bloqueo

Dado que el acceso de un usuario se encuentra bloqueado, cuando transcurren cinco (5) minutos desde el momento en que se aplicó el bloqueo, entonces el sistema deberá finalizar automáticamente el período de bloqueo.

### CA-03. Impedimento de acceso durante el bloqueo

Dado que el acceso de un usuario se encuentra bloqueado, cuando intenta autenticarse antes de que finalicen los cinco (5) minutos, entonces el sistema deberá rechazar el intento e impedir el acceso a la cuenta.

### CA-04. Nuevo intento después del bloqueo

Dado que el período de bloqueo de un usuario ha finalizado, cuando este intenta autenticarse nuevamente, entonces el sistema deberá permitirle realizar un nuevo intento de autenticación.

### CA-05. Restablecimiento del contador tras una autenticación exitosa

Dado que un usuario ha registrado uno o más intentos de autenticación fallidos, cuando realiza una autenticación exitosa antes de alcanzar el límite de cinco intentos consecutivos, entonces el sistema deberá restablecer el contador de intentos fallidos a cero.

### CA-06. Persistencia del estado de bloqueo

Dado que un usuario ha alcanzado cinco intentos consecutivos de autenticación fallidos, cuando el sistema activa el bloqueo temporal, entonces deberá almacenar el estado del bloqueo y su tiempo de finalización, de manera que la restricción se mantenga incluso si el servidor se reinicia.

### CA-07. Conservación del tiempo de bloqueo

Dado que un usuario se encuentra bloqueado temporalmente, cuando realiza nuevos intentos de autenticación durante los cinco minutos de bloqueo, entonces el sistema deberá mantener el tiempo de finalización establecido inicialmente, sin reiniciar ni extender el período de bloqueo.

### CA-08. Nuevo ciclo después de un bloqueo finalizado

Dado que el período de bloqueo de un usuario ha finalizado, cuando realiza un intento de autenticación con credenciales incorrectas, entonces el sistema deberá registrarlo como el primer intento fallido de un nuevo ciclo, dejando el contador en uno (1) y sin activar un nuevo bloqueo.

### CA-09. Usuario inexistente o inactivo

Dado que el nombre de usuario ingresado no corresponde a una cuenta registrada, o corresponde a una cuenta inactiva, cuando se realiza un intento de autenticación, entonces el sistema deberá rechazarlo con el mensaje «Credenciales incorrectas», sin indicar si la cuenta existe o está inactiva, y sin modificar el contador de intentos fallidos ni el estado de bloqueo.

---

## 4. Caso de uso

### CU-03. Bloquear acceso tras intentos fallidos

#### 4.1 Actor

El actor que participa en este caso de uso es:

**Usuario del sistema**

El usuario intenta autenticarse en el sistema mediante sus credenciales de acceso.

#### 4.2 Sistema

**Sistema de gestión y control de inventario para productos farmacéuticos.**

El sistema es responsable de verificar los intentos de autenticación y aplicar un bloqueo temporal de cinco (5) minutos cuando se alcanzan cinco intentos consecutivos de autenticación fallidos.

#### 4.3 Objetivo

Proteger el acceso al sistema mediante el bloqueo temporal del acceso de un usuario después de cinco intentos consecutivos de autenticación fallidos.

#### 4.4 Flujo principal

1. El usuario ingresa sus credenciales de acceso.
2. El sistema verifica que la cuenta no tenga un bloqueo vigente.
3. El sistema verifica las credenciales proporcionadas.
4. El sistema identifica que las credenciales son incorrectas.
5. El sistema registra el intento de autenticación fallido.
6. El usuario continúa realizando intentos de autenticación con credenciales incorrectas.
7. El sistema verifica que se ha alcanzado el quinto intento consecutivo fallido.
8. El sistema activa el bloqueo temporal de la cuenta durante cinco (5) minutos y guarda su hora de finalización.
9. El sistema informa al usuario que su acceso ha sido bloqueado temporalmente.

#### 4.5 Flujos alternativos

**FA-01. Autenticación exitosa antes del quinto intento**

1. El usuario ingresa sus credenciales de acceso.
2. El sistema verifica que la cuenta no tenga un bloqueo vigente.
3. El sistema verifica que las credenciales son correctas.
4. El sistema restablece el contador de intentos fallidos a cero.
5. El sistema permite el acceso al usuario.

**FA-02. Intento de autenticación durante el bloqueo**

1. El usuario intenta autenticarse mientras su cuenta se encuentra bloqueada.
2. El sistema verifica que el período de bloqueo continúa vigente.
3. El sistema rechaza el intento sin verificar las credenciales y sin modificar el contador ni la hora de finalización del bloqueo.
4. El sistema informa al usuario que debe esperar hasta que finalice el período de bloqueo.

**FA-03. Finalización del período de bloqueo**

1. El usuario intenta autenticarse nuevamente.
2. El sistema verifica que ya se alcanzó la hora de finalización del bloqueo.
3. El sistema da por finalizado el bloqueo temporal.
4. El sistema evalúa el nuevo intento de autenticación.

**FA-04. Usuario inexistente o inactivo**

1. El usuario ingresa sus credenciales de acceso.
2. El sistema determina que el nombre de usuario no corresponde a una cuenta registrada o que la cuenta está inactiva.
3. El sistema rechaza el intento sin modificar el contador de intentos fallidos ni el estado de bloqueo.
4. El sistema informa «Credenciales incorrectas», sin indicar si la cuenta existe o está inactiva.

---

## 5. Caso contemplado respecto al caso de uso

### Caso contemplado: Bloqueo exitoso después de cinco intentos fallidos

#### Precondiciones

Antes de ejecutar el caso de uso:

- El usuario debe encontrarse registrado y activo en el sistema.
- El usuario debe encontrarse en el proceso de autenticación.
- El usuario debe haber realizado cuatro intentos consecutivos de autenticación fallidos.
- La cuenta no debe tener un bloqueo vigente.

#### Flujo principal

| **Paso** | **Actor** | **Sistema** |
| -------- | -------- | -------- |
| 1 | El usuario ingresa sus credenciales de autenticación. | El sistema recibe las credenciales ingresadas. |
| 2 | El usuario intenta iniciar sesión. | El sistema verifica que la cuenta no tenga un bloqueo vigente. |
| 3 | — | El sistema verifica las credenciales y determina que la autenticación es fallida. |
| 4 | — | El sistema registra el quinto intento consecutivo de autenticación fallido. |
| 5 | — | El sistema identifica que se han alcanzado cinco intentos consecutivos fallidos. |
| 6 | — | El sistema bloquea temporalmente el acceso del usuario durante cinco (5) minutos y guarda la hora de finalización. |
| 7 | — | El sistema informa al usuario que su acceso ha sido bloqueado temporalmente. |

#### Resultado esperado

El sistema bloquea temporalmente el acceso del usuario después de cinco intentos consecutivos de autenticación fallidos.

El bloqueo tiene una duración de cinco (5) minutos, durante los cuales el usuario no puede autenticarse en el sistema.

Los comportamientos relacionados con los intentos de autenticación durante el bloqueo y la finalización del período de bloqueo se describen en los flujos alternativos del CU-03.

---

## 6. Relación entre el requisito, historia de usuario, criterios de aceptación y caso de uso

| Elemento | Código | Descripción |
|---|---|---|
| Requisito funcional | RF-03 | Bloqueo temporal de acceso por intentos fallidos |
| Historia de usuario | HU-04 | Bloqueo temporal del acceso después de cinco intentos consecutivos fallidos |
| Criterio de aceptación | CA-01 | Bloqueo después de cinco intentos fallidos |
| Criterio de aceptación | CA-02 | Duración del bloqueo durante cinco (5) minutos |
| Criterio de aceptación | CA-03 | Impedimento de acceso durante el bloqueo |
| Criterio de aceptación | CA-04 | Nuevo intento después del bloqueo |
| Criterio de aceptación | CA-05 | Restablecimiento del contador tras una autenticación exitosa |
| Criterio de aceptación | CA-06 | Persistencia del estado de bloqueo |
| Criterio de aceptación | CA-07 | Conservación del tiempo de bloqueo |
| Criterio de aceptación | CA-08 | Nuevo ciclo después de un bloqueo finalizado |
| Criterio de aceptación | CA-09 | Usuario inexistente o inactivo |
| Caso de uso | CU-03 | Bloquear acceso tras intentos fallidos |

---

## 7. Alcance del caso de uso

Este caso de uso contempla exclusivamente la implementación del bloqueo temporal del acceso de un usuario después de cinco (5) intentos consecutivos de autenticación fallidos, estableciendo una duración de cinco (5) minutos para el bloqueo.

También contempla la verificación del estado de bloqueo, el impedimento de nuevos intentos de autenticación durante dicho período y el restablecimiento del acceso una vez finalizado el bloqueo.

No contempla:

- Registro de nuevos usuarios.
- Modificación de usuarios.
- Eliminación de usuarios.
- Recuperación de contraseñas.
- Cambio de contraseñas.
- Gestión de permisos.
- Administración de roles.
- Registro de intentos exitosos de autenticación.
- Creación de sesiones o tokens después de una autenticación exitosa.
- Verificación mediante CAPTCHA.
- Gestión de productos.
- Gestión de lotes.
- Registro de entradas de inventario.
- Registro de salidas de inventario.
- Exportación del inventario.
- Gestión de proveedores.
- Compras.
- Ventas.
- Facturación.
- Procesos contables.

El objetivo es implementar una medida de seguridad que permita proteger el acceso al sistema mediante el bloqueo temporal de una cuenta después de cinco intentos consecutivos de autenticación fallidos, garantizando el cumplimiento del período de bloqueo establecido.

---

## 8. Historial de cambios

| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-07 | Se corrigió el título de CA-04, que decía «Bloqueo por intentos consecutivos», por «Nuevo intento después del bloqueo», y se unificó su descripción en la tabla de la sección 6. | El título anterior no correspondía al contenido del criterio. |
| 2026-12-07 | Se agregó al flujo principal y a FA-01 el paso «El sistema verifica que la cuenta no tenga un bloqueo vigente», antes de verificar las credenciales. | Durante un bloqueo se debe rechazar el intento aun con credenciales correctas (RN-04 en `REQ-RF-03.md`); para eso el bloqueo se revisa primero. |
| 2026-12-07 | En FA-01 se invirtió el orden: primero se restablece el contador y después se permite el acceso. | El estado se guarda antes de responder al usuario, como muestra el diagrama de secuencia de CU-03. |
| 2026-12-07 | Se precisó FA-02: el intento se rechaza sin verificar las credenciales y sin modificar el contador ni la hora de finalización. | Los intentos durante el bloqueo no lo reinician ni lo extienden (RN-06, CA-07). |
| 2026-12-07 | Se reescribió FA-03 para que la finalización se reconozca cuando el usuario vuelve a intentar. | La versión anterior sugería que el sistema finaliza el bloqueo por su cuenta, lo que implicaría un proceso en segundo plano. RN-05 establece que la finalización se reconoce en el siguiente intento, comparando la hora actual con la de finalización. |
| 2026-12-07 | Se agregaron como precondiciones que el usuario esté activo y que la cuenta no tenga un bloqueo vigente, y se añadió el guardado de la hora de finalización en el flujo del caso contemplado. | Consistencia con la precondición del CU-03 en `REQ-RF-03.md` y con CA-06. |
| 2026-12-07 | Se agregó CA-08 (nuevo ciclo después de un bloqueo finalizado) y la regla de mantenimiento en la nota inicial. | Mantener los mismos criterios que `REQ-RF-03.md`, donde se incorporó RN-07. |
| 2026-12-08 | Se agregaron CA-09 y FA-04 (usuario inexistente o inactivo). | Mantener los mismos criterios y flujos que `REQ-RF-03.md`, donde se incorporó RN-08. |
| 2026-12-08 | Se agregaron a la sección 7 la creación de sesiones o tokens y la verificación mediante CAPTCHA como aspectos no contemplados. | Decisiones del equipo registradas en el ADR-0005. |
