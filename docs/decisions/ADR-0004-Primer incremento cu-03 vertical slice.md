# ADR-0002: Stack tecnológico

**Autores:**

- Junior Andrés Arrieta Tabaco
- Edgar Mauricio Montufar Molano
- Kevin Alexis Bermúdez Caicedo
- Antonio José Moreno López

**Fecha:** 2026-09-29

## Estado

**Aceptado**

*Registrado inicialmente con la lista de tecnologías y aceptado por el equipo el 2026-12-08, fecha en la que se completaron las secciones de la plantilla.*

## Contexto

El sistema de gestión y control de inventario farmacéutico (ADR-0001) se plantea como una aplicación web. Los usuarios interactúan con una interfaz en el navegador, que se comunica con una API en el servidor. La API aplica las reglas del sistema y guarda la información en una base de datos.

La información que se maneja es estructurada y está relacionada entre sí: usuarios, roles, productos, lotes, movimientos y el estado de autenticación de cada usuario. Además, el modelo de datos necesita claves primarias y foráneas, valores únicos y validaciones sobre los datos almacenados.

El equipo debía elegir las tecnologías para el frontend, el backend, la base de datos y el control de versiones. Necesitábamos herramientas que ya conociéramos o que pudiéramos aprender rápido, porque el tiempo del semestre es limitado y el objetivo es construir y probar los requisitos del sistema.

## Decisión

Utilizaremos el siguiente stack tecnológico:

- **Frontend:** React
- **Backend:** Node.js + Express
- **Base de datos:** PostgreSQL
- **Control de versiones:** Git + GitHub

Elegimos React y Node.js con Express porque el equipo ya tenía conocimientos de ellos y porque su curva de aprendizaje es menor que la de las demás opciones que consideramos.

Elegimos PostgreSQL porque es una base de datos relacional que permite definir claves primarias y foráneas, restricciones de unicidad y validaciones sobre los valores almacenados, que son las restricciones que necesita el modelo de datos. También ofrece el tipo `timestamp with time zone`, que usamos para guardar la hora de finalización de los bloqueos.

Git y GitHub se usan para el control de versiones y el trabajo colaborativo del equipo.

## Alternativas consideradas

### Alternativa 1 — Angular o Vue para el frontend

Son frameworks utilizados para construir aplicaciones web, al igual que React.

Decidimos no elegirlos porque el equipo tenía más conocimientos de React y su curva de aprendizaje nos resultaba más corta.

### Alternativa 2 — Python con Django o Java con Spring para el backend

Ambos permiten construir APIs y aplicaciones web completas.

Decidimos no elegirlos porque su curva de aprendizaje era mayor para el equipo. Además, con Node.js se utiliza JavaScript tanto en el frontend como en el backend, lo que facilita que todos los integrantes comprendan el código del proyecto.

### Alternativa 3 — MySQL como base de datos

Es una base de datos relacional ampliamente utilizada.

Decidimos utilizar PostgreSQL por las restricciones y los tipos de datos que necesita el modelo, descritos en la decisión.

## Consecuencias

### Positivas

- El equipo trabaja con tecnologías que ya conoce o que puede aprender en poco tiempo.
- Se utiliza JavaScript en el frontend y en el backend, por lo que todos los integrantes pueden leer y comprender el código de las distintas capas.
- PostgreSQL permite que la base de datos rechace estados inválidos, además de las validaciones que realiza el backend.
- Git y GitHub permiten mantener el historial del proyecto y organizar el trabajo entre los integrantes.

### Negativas

- Será necesario configurar y mantener dos aplicaciones separadas, el frontend y el backend, cada una con sus propias dependencias.
- Express no impone una estructura de carpetas, por lo que el equipo debe definir y respetar su propia organización del código.
- Cada integrante necesita instalar PostgreSQL, o un entorno equivalente, para ejecutar el sistema y sus pruebas.
