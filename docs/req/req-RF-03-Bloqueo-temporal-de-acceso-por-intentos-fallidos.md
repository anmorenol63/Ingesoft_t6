# RF-03. Bloqueo temporal de acceso por intentos fallidos.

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

### CA-04. Bloqueo por intentos consecutivos

Dado que el período de bloqueo de un usuario ha finalizado, cuando este intenta autenticarse nuevamente, entonces el sistema deberá permitirle realizar un nuevo intento de autenticación.

### CA-05. Restablecimiento del contador tras una autenticación exitosa

Dado que un usuario ha registrado uno o más intentos de autenticación fallidos, cuando realiza una autenticación exitosa antes de alcanzar el límite de cinco intentos consecutivos, entonces el sistema deberá restablecer el contador de intentos fallidos a cero.

### CA-06. Persistencia del estado de bloqueo

Dado que un usuario ha alcanzado cinco intentos consecutivos de autenticación fallidos, cuando el sistema activa el bloqueo temporal, entonces deberá almacenar el estado del bloqueo y su tiempo de finalización, de manera que la restricción se mantenga incluso si el servidor se reinicia.

### CA-07. Conservación del tiempo de bloqueo

Dado que un usuario se encuentra bloqueado temporalmente, cuando realiza nuevos intentos de autenticación durante los cinco minutos de bloqueo, entonces el sistema deberá mantener el tiempo de finalización establecido inicialmente, sin reiniciar ni extender el período de bloqueo.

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
2. El sistema verifica las credenciales proporcionadas.
3. El sistema identifica que las credenciales son incorrectas.
4. El sistema registra el intento de autenticación fallido.
5. El usuario continúa realizando intentos de autenticación con credenciales incorrectas.
6. El sistema verifica que se ha alcanzado el quinto intento consecutivo fallido.
7. El sistema activa el bloqueo temporal de la cuenta durante cinco (5) minutos.
8. El sistema informa al usuario que su acceso ha sido bloqueado temporalmente.

#### 4.5 Flujos alternativos

**FA-01. Autenticación exitosa antes del quinto intento**

1. El usuario ingresa sus credenciales de acceso.
2. El sistema verifica que las credenciales son correctas.
3. El sistema permite el acceso al usuario.
4. El sistema restablece el contador de intentos fallidos a cero.

**FA-02. Intento de autenticación durante el bloqueo**

1. El usuario intenta autenticarse mientras su cuenta se encuentra bloqueada.
2. El sistema verifica que el período de bloqueo continúa vigente.
3. El sistema rechaza el intento de autenticación.
4. El sistema informa al usuario que debe esperar hasta que finalice el período de bloqueo.

**FA-03. Finalización del período de bloqueo**

1. El sistema verifica que han transcurrido los cinco (5) minutos de bloqueo.
2. El sistema finaliza el bloqueo temporal.
3. El usuario intenta autenticarse nuevamente.
4. El sistema permite realizar un nuevo intento de autenticación.

---

## 5. Caso contemplado respecto al caso de uso

### Caso contemplado: Bloqueo exitoso después de cinco intentos fallidos

#### Precondiciones

Antes de ejecutar el caso de uso:

- El usuario debe encontrarse registrado en el sistema.
- El usuario debe encontrarse en el proceso de autenticación.
- El usuario debe haber realizado cuatro intentos consecutivos de autenticación fallidos.

#### Flujo principal

| **Paso** | **Actor** | **Sistema** |
| -------- | -------- | -------- |
| 1 | El usuario ingresa sus credenciales de autenticación. | El sistema recibe las credenciales ingresadas. |
| 2 | El usuario intenta iniciar sesión. | El sistema verifica las credenciales y determina que la autenticación es fallida. |
| 3 | — | El sistema registra el quinto intento consecutivo de autenticación fallido. |
| 4 | — | El sistema identifica que se han alcanzado cinco intentos consecutivos fallidos. |
| 5 | — | El sistema bloquea temporalmente el acceso del usuario durante cinco (5) minutos. |
| 6 | — | El sistema informa al usuario que su acceso ha sido bloqueado temporalmente. |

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
| Criterio de aceptación | CA-04 | Restablecimiento del acceso después del bloqueo |
| Criterio de aceptación | CA-05 | Restablecimiento del contador tras una autenticación exitosa |
| Criterio de aceptación | CA-06 | Persistencia del estado de bloqueo |
| Criterio de aceptación | CA-07 | Conservación del tiempo de bloqueo |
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
