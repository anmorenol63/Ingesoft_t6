<!--
HOW TO USE THIS TEMPLATE
------------------------
1. Copy this file and rename it to the requirement's ID, e.g. REQ-01.md.
2. Fill in every section. If a section genuinely does not apply to this
   requirement (not every requirement has a Business Rule or a Constraint),
   write "N/A — none identified" and say why in one line. Never invent
   content to fill a blank cell — that breaks the rule we've followed since
   Class 8: specification is not invention.
3. If something is unknown rather than inapplicable, use the Open
   Questions section instead of guessing.
4. See REQ-07_Example.md (Food Delivery System) for a fully filled-in
   reference before you start.
-->

# REQ-RF-03 — Bloquear acceso tras intentos fallidos

| Atributo | Detalle |
|---|---|
| **Estado** | Evaluado |
| **Equipo / Autores** | Junior Andrés Arrieta Tabaco, Kevin Alexis Bermúdez Caicedo, Edgar Mauricio Montufar Molano y Antonio José Moreno López |
| **Fecha** | 2026-10-09 |
| **Última actualización** | 2026-12-08 |
| **Historia de usuario / Criterios de aceptación vinculados** | HU-04, CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08 y CA-09 |

---

## 1. Descripción general

**Declaración de requisitos**

> El sistema debe bloquear temporalmente el acceso de un usuario durante cinco minutos después de cinco intentos consecutivos de autenticación fallidos. Durante este período, el sistema debe impedir que el usuario vuelva a autenticarse.

**Tipo:** Funcional (*Seguridad*).

Este requisito busca proteger el acceso al sistema mediante un mecanismo de bloqueo temporal después de múltiples intentos consecutivos de autenticación fallidos. Aunque establece un comportamiento específico que puede verificarse mediante pruebas, su propósito principal es fortalecer la seguridad del sistema.

**Fuente / evidencia**

> Documentación de requisitos del proyecto — RF-03: «Bloqueo temporal de acceso por intentos fallidos», HU-04, criterios de aceptación CA-01 a CA-09 y caso de uso CU-03.

El requisito fue definido por el equipo durante la elaboración de los requisitos del sistema como una medida de seguridad para proteger el acceso de los usuarios. No se realizaron entrevistas para identificar esta necesidad.

**Necesidad**

> Proteger el acceso a las cuentas de usuario y limitar los intentos de autenticación después de cinco intentos consecutivos fallidos.

**Valor / Justificación**

> Reducir el riesgo de intentos reiterados de acceso no autorizado mediante el bloqueo temporal de la autenticación después de cinco intentos consecutivos fallidos.

---

## 2. Contexto

**Reglas de negocio**

> **RN-01 (Límite de intentos fallidos):** Una cuenta de usuario podrá acumular hasta cuatro intentos consecutivos de autenticación fallidos. Al registrarse un quinto intento consecutivo fallido, el sistema deberá activar el bloqueo temporal de la cuenta.

> **RN-02 (Reinicio del contador por autenticación exitosa):** Cuando un usuario se autentique correctamente antes de alcanzar el límite de cinco intentos fallidos consecutivos, el sistema deberá restablecer inmediatamente el contador de intentos fallidos a cero.

> **RN-03 (Duración del bloqueo temporal):** Cuando una cuenta alcance cinco intentos consecutivos de autenticación fallidos, el sistema deberá bloquear temporalmente el acceso durante cinco (5) minutos, contados desde el momento en que se active el bloqueo.

> **RN-04 (Restricción de autenticación durante el bloqueo):** Mientras una cuenta se encuentre bloqueada, el sistema deberá impedir cualquier nuevo intento de autenticación, independientemente de que el usuario proporcione credenciales correctas o incorrectas.

> **RN-05 (Finalización automática del bloqueo):** Una vez transcurridos los cinco (5) minutos establecidos, el sistema deberá finalizar automáticamente el bloqueo temporal y permitir que el usuario pueda realizar un nuevo intento de autenticación.
>
> *Aclaración:* la finalización es automática porque no requiere la intervención de un administrador ni un proceso en segundo plano. El sistema la reconoce en el siguiente intento, comparando la hora actual con la hora de finalización del bloqueo.

> **RN-06 (Conservación del período de bloqueo):** Los nuevos intentos de autenticación realizados durante el período de bloqueo no deberán reiniciar ni extender su duración. El bloqueo deberá finalizar en el momento establecido inicialmente.

> **RN-07 (Nuevo ciclo después de un bloqueo finalizado):** Cuando haya finalizado el período de bloqueo y el siguiente intento de autenticación sea fallido, el sistema deberá iniciar un nuevo ciclo de intentos: el contador de intentos fallidos quedará en uno (1) y no se activará un nuevo bloqueo. Si ese intento es exitoso, el contador se restablecerá a cero, igual que en RN-02.
>
> *Origen:* esta regla resuelve la pregunta abierta PA-01. La precisión ya estaba definida en el diseño de interacción y datos (sección 2.4) y se incorpora aquí para que el comportamiento que se implementará y probará tenga una regla de negocio que lo respalde.

> **RN-08 (Usuario inexistente o inactivo):** Cuando el nombre de usuario no corresponda a una cuenta registrada, o la cuenta esté inactiva, el sistema deberá rechazar el intento con el mismo mensaje utilizado para las credenciales incorrectas («Credenciales incorrectas»), sin indicar si la cuenta existe o está inactiva, y sin incrementar el contador de intentos fallidos ni modificar el estado de autenticación.
>
> *Origen:* esta regla resuelve las preguntas abiertas PA-02 y PA-03.

**Restricciones**

> **REST-01 (Gestión en el servidor / Backend):** La lógica del temporizador de 5 minutos, el contador de intentos y el bloqueo deben ser procesados y validados exclusivamente en el lado del servidor (*backend*) para evitar que el cliente o navegador pueda omitir la restricción alterando datos locales.

**Supuestos**

> **SUP-01 (Sincronización horaria del servidor):** Se asume que el servidor cuenta con un servicio de tiempo (NTP) activo y sincronizado para calcular con precisión la ventana de bloqueo de 5 minutos.

> **SUP-02 (Existencia previa de la cuenta):** Se asume que las cuentas de los usuarios se registran previamente, fuera del alcance de este requisito. Los intentos con un nombre de usuario inexistente o con una cuenta inactiva se tratan según RN-08.

**Dependencias**

> **DEP-01 (Servicio de autenticación):** El mecanismo de bloqueo depende directamente del servicio central de autenticación encargado de procesar y validar las credenciales de entrada.

**Riesgos**

| Riesgo | Probabilidad | Impacto | Mitigación (opcional) |
|---|---|---|---|
| **Bloqueo intencional de usuarios legítimos:** un atacante que conozca un nombre de usuario válido puede forzar cinco intentos fallidos para impedirle el acceso durante cinco minutos. | Media | Alto | Evaluar la implementación de un CAPTCHA desde el primer intento para dificultar los intentos automatizados. Queda fuera del alcance de la Entrega 2 (PA-04). |
| **Finalización incorrecta del bloqueo temporal:** el sistema podría mantener una cuenta bloqueada después de que hayan transcurrido los cinco minutos establecidos, impidiendo que el usuario vuelva a intentar autenticarse. | Baja | Alto | Validar en el backend, en cada intento, si la hora actual ya alcanzó la hora de finalización del bloqueo, y permitir un nuevo intento cuando el período haya terminado. |
| **Pérdida del contador de intentos fallidos:** si el contador se almacena únicamente en la memoria del servidor, un reinicio podría hacer que se pierdan los intentos acumulados y el bloqueo vigente. | Media | Alto | Guardar el contador y la hora de finalización del bloqueo en PostgreSQL, según lo decidido en el ADR-0003, y comprobar que se conservan después de reiniciar el servidor (CA-06). |
| **Pérdida de intentos por solicitudes simultáneas:** si dos intentos fallidos del mismo usuario se procesan al mismo tiempo, ambos podrían leer el mismo contador y registrarse como uno solo, lo que permitiría superar el límite de cinco sin activar el bloqueo. | Baja | Alto | Leer y actualizar el estado de autenticación dentro de una misma transacción, bloqueando la fila (`SELECT … FOR UPDATE`), según el ADR-0005. |

**Preguntas abiertas (Open Questions)**

> **PA-01 (Contador después de un bloqueo vencido) — Resuelta:** RN-05 permitía un nuevo intento al terminar el bloqueo, pero no indicaba qué pasaba con el contador si ese intento volvía a fallar. Se resolvió con RN-07, verificada por CA-08.

> **PA-02 (Usuario inexistente) — Resuelta:** se preguntaba si el sistema debía mostrar el mismo mensaje que para una contraseña incorrecta cuando el nombre de usuario no existe. Se resolvió con RN-08, verificada por CA-09.

> **PA-03 (Usuario inactivo) — Resuelta:** no estaba definido qué debía ocurrir si una cuenta inactiva intentaba autenticarse. Se resolvió con RN-08, verificada por CA-09.

> **PA-04 (CAPTCHA) — Resuelta:** el CAPTCHA propuesto como mitigación del primer riesgo queda fuera del alcance de la Entrega 2, según el ADR-0005.

---

## 3. Prioridad y estimación

**Modelo de priorización utilizado:** MoSCoW

**Prioridad asignada:**

> Debido a que el sistema gestiona el acceso a la información del inventario farmacéutico, asignamos la prioridad **Must have (Imprescindible)** al bloqueo temporal después de cinco intentos consecutivos de autenticación fallidos. Esta funcionalidad establece una medida de protección frente a intentos repetidos de acceso y contribuye a la seguridad del sistema.
>
> Consideramos la categoría **Should have (Debería tener)**, pero la descartamos porque aplazar esta funcionalidad dejaría sin implementar la medida de protección definida para la autenticación. Por esta razón, priorizamos el bloqueo temporal y las pruebas necesarias para verificar su funcionamiento frente a mejoras secundarias que no afecten directamente al control de acceso.

**Estimación (confianza):** Media (Medium)

> El requisito define claramente las condiciones principales del bloqueo: cinco intentos consecutivos de autenticación fallidos y una duración de cinco minutos. La confianza de la estimación es media porque, aunque el comportamiento esperado está delimitado, su implementación requiere considerar el registro de intentos fallidos, el control del tiempo de bloqueo, la persistencia del estado en la base de datos y la verificación de que el acceso vuelva a estar disponible al finalizar dicho período.

---

## 4. Representaciones — El requisito no es la representación

### 4.1 Historia de usuario

> **HU-04.** Como usuario del sistema, quiero que mi acceso sea bloqueado temporalmente durante cinco (5) minutos después de cinco (5) intentos consecutivos de autenticación fallidos, para proteger mi cuenta ante múltiples intentos de acceso no autorizados.

*Verificación:* la historia de usuario expresa el objetivo de seguridad que necesita el usuario, mientras que el bloqueo durante cinco minutos después de cinco intentos fallidos establece el comportamiento esperado del sistema.

### 4.2 Criterios de aceptación

**CA-01 — Bloqueo después de cinco intentos fallidos**

> Dado que un usuario intenta autenticarse en el sistema, cuando registra cinco intentos consecutivos de autenticación fallidos, entonces el sistema deberá bloquear temporalmente su acceso durante cinco (5) minutos.

**CA-02 — Duración del bloqueo**

> Dado que el acceso de un usuario se encuentra bloqueado, cuando transcurren cinco (5) minutos desde el momento en que se aplicó el bloqueo, entonces el sistema deberá finalizar automáticamente el período de bloqueo.

**CA-03 — Impedimento de acceso durante el bloqueo**

> Dado que el acceso de un usuario se encuentra bloqueado, cuando intenta autenticarse antes de que finalicen los cinco (5) minutos, entonces el sistema deberá rechazar el intento e impedir el acceso a la cuenta.

**CA-04 — Nuevo intento después del bloqueo**

> Dado que el período de bloqueo de un usuario ha finalizado, cuando este intenta autenticarse nuevamente, entonces el sistema deberá permitirle realizar un nuevo intento de autenticación.

**CA-05 — Restablecimiento del contador tras una autenticación exitosa**

> Dado que un usuario ha registrado uno o más intentos de autenticación fallidos, cuando realiza una autenticación exitosa antes de alcanzar el límite de cinco intentos consecutivos, entonces el sistema deberá restablecer el contador de intentos fallidos a cero.

**CA-06 — Persistencia del estado de bloqueo**

> Dado que un usuario ha alcanzado cinco intentos consecutivos de autenticación fallidos, cuando el sistema activa el bloqueo temporal, entonces deberá almacenar el estado del bloqueo y su tiempo de finalización, de manera que la restricción se mantenga incluso si el servidor se reinicia.

**CA-07 — Conservación del tiempo de bloqueo**

> Dado que un usuario se encuentra bloqueado temporalmente, cuando realiza nuevos intentos de autenticación durante los cinco minutos de bloqueo, entonces el sistema deberá mantener el tiempo de finalización establecido inicialmente, sin reiniciar ni extender el período de bloqueo.

**CA-08 — Nuevo ciclo después de un bloqueo finalizado**

> Dado que el período de bloqueo de un usuario ha finalizado, cuando realiza un intento de autenticación con credenciales incorrectas, entonces el sistema deberá registrarlo como el primer intento fallido de un nuevo ciclo, dejando el contador en uno (1) y sin activar un nuevo bloqueo.

**CA-09 — Usuario inexistente o inactivo**

> Dado que el nombre de usuario ingresado no corresponde a una cuenta registrada, o corresponde a una cuenta inactiva, cuando se realiza un intento de autenticación, entonces el sistema deberá rechazarlo con el mensaje «Credenciales incorrectas», sin indicar si la cuenta existe o está inactiva, y sin modificar el contador de intentos fallidos ni el estado de bloqueo.

### 4.3 Caso de uso

| **Campo** | **Descripción** |
|---|---|
| **Código y nombre del caso de uso** | CU-03 — Bloquear acceso tras intentos fallidos |
| **Actor** | Usuario del sistema (regente de farmacia o auxiliar de farmacia) |
| **Objetivo** | Proteger el acceso al sistema mediante un bloqueo temporal después de cinco intentos consecutivos de autenticación fallidos. |
| **Desencadenante** | El usuario realiza un intento de autenticación. |
| **Precondición** | El usuario está en el proceso de autenticación. En el flujo principal y en FA-01 a FA-03, la cuenta se encuentra registrada y activa; en caso contrario, se aplica FA-04. |

**Flujo principal — Bloqueo después del quinto intento fallido**

1. El usuario ingresa sus credenciales de acceso.
2. El sistema verifica que la cuenta no tenga un bloqueo vigente.
3. El sistema verifica las credenciales proporcionadas.
4. El sistema identifica que las credenciales son incorrectas.
5. El sistema registra el intento de autenticación fallido.
6. El usuario continúa realizando intentos de autenticación con credenciales incorrectas.
7. El sistema verifica que se ha alcanzado el quinto intento consecutivo fallido.
8. El sistema activa el bloqueo temporal de la cuenta durante cinco (5) minutos y guarda su hora de finalización.
9. El sistema informa al usuario que su acceso ha sido bloqueado temporalmente.

**Flujos alternativos**

> **FA-01 — Autenticación exitosa antes del quinto intento:**
> 1. El usuario ingresa sus credenciales de acceso.
> 2. El sistema verifica que la cuenta no tenga un bloqueo vigente.
> 3. El sistema verifica que las credenciales son correctas.
> 4. El sistema restablece el contador de intentos fallidos a cero.
> 5. El sistema permite el acceso al usuario.

> **FA-02 — Intento de autenticación durante el bloqueo:**
> 1. El usuario intenta autenticarse mientras su cuenta se encuentra bloqueada.
> 2. El sistema verifica que el período de bloqueo continúa vigente.
> 3. El sistema rechaza el intento sin verificar las credenciales y sin modificar el contador ni la hora de finalización del bloqueo.
> 4. El sistema informa al usuario que debe esperar hasta que finalice el período de bloqueo.

> **FA-03 — Finalización del período de bloqueo:**
> 1. El usuario intenta autenticarse nuevamente.
> 2. El sistema verifica que ya se alcanzó la hora de finalización del bloqueo.
> 3. El sistema da por finalizado el bloqueo temporal.
> 4. El sistema evalúa el nuevo intento de autenticación.

> **FA-04 — Usuario inexistente o inactivo:**
> 1. El usuario ingresa sus credenciales de acceso.
> 2. El sistema determina que el nombre de usuario no corresponde a una cuenta registrada o que la cuenta está inactiva.
> 3. El sistema rechaza el intento sin modificar el contador de intentos fallidos ni el estado de bloqueo.
> 4. El sistema informa «Credenciales incorrectas», sin indicar si la cuenta existe o está inactiva.

**Postcondición**

> Si se alcanzan cinco intentos consecutivos fallidos, el acceso del usuario queda bloqueado durante cinco minutos y el estado del bloqueo queda almacenado. Los intentos realizados durante ese período no modifican su duración. Una vez finalizado el período, el sistema permite que el usuario vuelva a intentar autenticarse; si ese intento falla, comienza un nuevo ciclo con el contador en uno. Si la autenticación es exitosa, el contador queda en cero. Los intentos con un nombre de usuario inexistente o con una cuenta inactiva no modifican ningún estado de autenticación.

---

**Diagrama de flujo**

```mermaid
flowchart TD
    A([Inicio: el usuario<br/>intenta autenticarse]) --> N{¿La cuenta<br/>existe y está<br/>activa?}

    N -- No --> O[FA-04: el sistema<br/>informa que las<br/>credenciales<br/>son incorrectas<br/>sin modificar<br/>ningún estado]
    O --> Z

    N -- Sí --> B{¿La cuenta<br/>tiene un<br/>bloqueo<br/>vigente?}

    B -- Sí --> C[FA-02: el sistema<br/>rechaza el intento<br/>sin modificar<br/>el contador<br/>ni el bloqueo]
    C --> D[El sistema<br/>informa que<br/>debe esperar<br/>a que finalice<br/>el bloqueo]
    D --> Z([Fin del intento])

    B -- No --> E[El sistema<br/>verifica las<br/>credenciales]
    E --> F{¿Credenciales<br/>válidas?}

    F -- Sí --> G[FA-01: el sistema<br/>restablece<br/>el contador<br/>a cero]
    G --> H[El sistema<br/>permite<br/>el acceso]
    H --> Z

    F -- No --> I[El sistema<br/>registra el<br/>intento fallido]
    I --> J{¿Se alcanzaron<br/>cinco intentos<br/>fallidos<br/>consecutivos?}

    J -- No --> K[El sistema<br/>informa que las<br/>credenciales<br/>son incorrectas]
    K --> Z

    J -- Sí --> L[El sistema<br/>bloquea el acceso<br/>durante cinco<br/>minutos y guarda<br/>la hora de<br/>finalización]
    L --> M[El sistema<br/>informa que<br/>el acceso está<br/>bloqueado<br/>temporalmente]
    M --> Z

    classDef principal fill:#1f3a70,color:#ffffff,stroke:#14284d
    classDef alternativo fill:#f0ad4e,color:#000000,stroke:#b87916
    classDef excepcion fill:#c9302c,color:#ffffff,stroke:#8b1e1a

    class A,N,B,E,F,I,J,L,M principal
    class G,H,K,O alternativo
    class C,D excepcion
```

*Nota:* cuando se alcanza la hora de finalización del bloqueo, la pregunta "¿La cuenta tiene un bloqueo vigente?" responde "No" en el siguiente intento, y el sistema vuelve a evaluar las credenciales (FA-03). Si las credenciales son incorrectas, el intento se registra como el primero de un nuevo ciclo (RN-07), por lo que la pregunta "¿Se alcanzaron cinco intentos fallidos consecutivos?" responde "No".

---

## 5. Trazabilidad e impacto

**Trazabilidad hacia atrás — ¿Por qué existe este requisito?**

> HU-04 — Necesidad de proteger el acceso a la cuenta frente a múltiples intentos fallidos → RF-03 — Bloqueo temporal de acceso por intentos fallidos → RN-01 a RN-08 → CA-01 a CA-09 → CU-03 — Bloquear acceso tras intentos fallidos.

La historia de usuario expresa la necesidad de seguridad que origina el requisito. Las reglas de negocio definen las condiciones del bloqueo, los criterios de aceptación especifican cómo verificar su cumplimiento y el caso de uso describe el flujo de interacción. El ADR-0001 establece el alcance general del sistema de inventario farmacéutico, pero no constituye evidencia específica del origen de este requisito.

**Relación entre reglas de negocio y criterios de aceptación**

| Regla o restricción | Criterios de aceptación que la verifican |
|---|---|
| RN-01 — Límite de intentos fallidos | CA-01 |
| RN-02 — Reinicio del contador por autenticación exitosa | CA-05 |
| RN-03 — Duración del bloqueo temporal | CA-01, CA-02 |
| RN-04 — Restricción de autenticación durante el bloqueo | CA-03 |
| RN-05 — Finalización automática del bloqueo | CA-02, CA-04 |
| RN-06 — Conservación del período de bloqueo | CA-07 |
| RN-07 — Nuevo ciclo después de un bloqueo finalizado | CA-08 |
| RN-08 — Usuario inexistente o inactivo | CA-09 |
| REST-01 — Gestión en el servidor y ADR-0003 — Persistencia | CA-06 |

**Trazabilidad hacia adelante — ¿Qué va a afectar esto?**

> RF-03 → Diseño arquitectónico y detallado (módulo de autenticación y autorización; clases `ServicioAutenticacion`, `EstadoAutenticacion`, `Usuario`, `RepositorioUsuario` y `RepositorioEstadoAutenticacion`) → ADR-0003 (persistencia de los intentos fallidos y del bloqueo en PostgreSQL) → Diseño de interacción y datos (diagrama de secuencia de CU-03, tabla `estado_autenticacion` y contrato de `autenticar`) → ADR-0004 (primer incremento de CU-03 mediante Vertical Slice) → ADR-0005 (implementación completa de RF-03 y control de concurrencia) → Documentación de la API (`docs/api/openapi.yaml`) → Pruebas (CA-01 a CA-09 y ejemplos verificables del contrato).

**Análisis de impacto: si este requisito cambia, ¿qué más podría tener que cambiar?**

- [x] Reglas de negocio
- [x] Restricciones
- [x] Dependencias
- [x] Riesgos
- [x] Criterios de aceptación
- [ ] Estimación
- [ ] Prioridad
- [x] Diseño
- [x] Pruebas

> Si cambia el mecanismo de autenticación o la política de bloqueo temporal, deberán revisarse las reglas de negocio, las restricciones, las dependencias y los riesgos. También cambiarían los criterios de aceptación si se modifica el número de intentos fallidos o la duración del bloqueo. En el diseño, el cambio afectaría a `EstadoAutenticacion`, a las restricciones de la tabla `estado_autenticacion` y al contrato de `autenticar`, y las pruebas deberían actualizarse para mantener el comportamiento esperado. La estimación y la prioridad se dejan sin marcar porque no se cuenta con una estimación previa ni con una decisión de priorización documentada que permita afirmar que cambiarían.

---

## 6. Validación — Criterios de calidad

- [x] **¿Es válido?** ¿Refleja una necesidad real y evidenciada, y no una inventada?
- [x] **¿Es claro y no ambiguo?** ¿Solo hay una interpretación razonable?
- [x] **¿Es atómico?** ¿Describe una expectativa que puede comprobarse de manera independiente, en lugar de agrupar varias funcionalidades distintas?
- [x] **¿Es necesario?** ¿Removerlo afectaría una necesidad real del sistema?
- [x] **¿Es factible?** ¿Puede implementarse de manera realista con los recursos y la tecnología disponibles para el equipo?
- [x] **¿Es verificable?** ¿Se puede demostrar de forma concreta si se cumple o no?
- [x] **¿Es consistente?** ¿Evita entrar en conflicto con los demás requisitos definidos?
- [x] **¿Está suficientemente completo?** ¿Se han definido las funciones y restricciones importantes?
- [x] **¿Es trazable?** ¿Cada parte del documento puede relacionarse con evidencia real, en lugar de haberse inventado para completar una sección?

> El requisito cuenta con una necesidad documentada en la HU-04, un objetivo de seguridad explícito y una relación directa con las reglas de negocio RN-01 a RN-08, los criterios de aceptación CA-01 a CA-09 y el caso de uso CU-03. Cada regla de negocio se verifica con al menos un criterio de aceptación. Su comportamiento principal es claro, se concentra en una regla de seguridad y puede verificarse mediante pruebas basadas en los cinco intentos consecutivos fallidos, los cinco minutos de bloqueo y la conservación del estado después de reiniciar el servidor. La funcionalidad es técnicamente razonable y ya cuenta con un diseño detallado y una decisión de persistencia (ADR-0003). Los aspectos que aún no están definidos se registran como preguntas abiertas en lugar de suponerse.
>
> Las preguntas abiertas PA-01 a PA-04 quedaron resueltas: PA-01 con RN-07, PA-02 y PA-03 con RN-08, y PA-04 al declarar el CAPTCHA fuera del alcance de la Entrega 2. Por eso se marca la casilla de completitud.

---

## 7. Historial de cambios

Esta sección registra los cambios hechos al requisito después de la Entrega 1, como lo pide la Entrega 2 («If the requirement changed after Delivery 1, state what changed and where the change is recorded»). Las secciones 1 a 6 conservan la estructura de la plantilla.

| Fecha | Cambio | Secciones afectadas | Motivo |
|---|---|---|---|
| 2026-12-06 | Actualización registrada por el equipo en el campo «Última actualización». | Varias | El detalle de esta actualización puede consultarse en el historial de commits del archivo en GitHub. |
| 2026-12-07 | Se agregó RN-07 (nuevo ciclo después de un bloqueo finalizado) y su criterio CA-08. PA-01 se marcó como resuelta. | 2, 4.2, 4.3 (postcondición y nota del diagrama), 5 | La precisión ya existía en el diseño de interacción y datos (sección 2.4), pero no tenía una regla de negocio ni un criterio de aceptación que permitieran verificarla. |
| 2026-12-07 | Se desmarcó «¿Está suficientemente completo?» en la validación. | 6 | Siguen abiertas PA-02, PA-03 y PA-04. Se sigue el criterio del ejemplo de la plantilla, que deja esa casilla sin marcar mientras haya preguntas abiertas. |
| 2026-12-08 | Se dividieron en líneas más cortas los textos de las cajas del diagrama de flujo. El contenido, las conexiones y los colores no cambiaron. | 4.3 | GitHub recortaba el texto de varias cajas al mostrar el diagrama. |
| 2026-12-08 | Se agregó RN-08 (usuario inexistente o inactivo), su criterio CA-09 y el flujo alternativo FA-04. PA-02 y PA-03 se marcaron como resueltas, se ajustaron SUP-02, la precondición, la postcondición y el diagrama de flujo. | 2, 4.2, 4.3, 5 | Decisión D4 del equipo: el sistema no debe revelar si una cuenta existe o está inactiva, y esos intentos no deben modificar el estado de autenticación. |
| 2026-12-08 | PA-04 se marcó como resuelta: el CAPTCHA queda fuera del alcance de la Entrega 2. Se marcó «¿Está suficientemente completo?». | 2, 6 | Decisión del equipo registrada en el ADR-0005. Ya no quedan preguntas abiertas. |
| 2026-12-08 | Se agregó el riesgo de pérdida de intentos por solicitudes simultáneas y se incorporaron el ADR-0005 y la documentación de la API a la trazabilidad hacia adelante. | 2, 5 | Decisión D12 del equipo (control de concurrencia) y documentación de la interfaz exigida en la Entrega 2. |
