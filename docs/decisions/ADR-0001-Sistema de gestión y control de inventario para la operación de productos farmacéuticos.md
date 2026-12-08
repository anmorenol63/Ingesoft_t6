# ADR-0001: Sistema de gestión y control de inventario para la operación de productos farmacéuticos

**Autores:**

- Junior Andrés Arrieta Tabaco
- Edgar Mauricio Montufar Molano
- Kevin Alexis Bermúdez Caicedo
- Antonio José Moreno López

**Fecha:** 2026-09-10

## Estado

**Aceptado**

*Propuesto el 2026-09-10 y aceptado posteriormente por el equipo. Las decisiones de diseño y los requisitos posteriores se construyeron sobre este alcance.*

## Contexto

El proyecto consiste en desarrollar un **sistema de gestión y control de inventario** orientado a la operación de productos farmacéuticos.

Este tipo de inventario requiere controlar no solamente la cantidad disponible de los productos, sino también información asociada a sus **lotes y fechas de vencimiento**.

Por esta razón, el sistema debe permitir mantener organizada la información de los productos y lotes, registrar los movimientos de entrada y salida del inventario, controlar los vencimientos y detectar niveles bajos de existencias.

El sistema estará enfocado exclusivamente en procesos relacionados con el **control de inventario**, manteniendo un alcance delimitado para evitar abarcar procesos de gestión empresarial que no hagan parte del inventario.

## Decisión

Se desarrollará un **sistema de gestión y control de inventario para la operación de productos farmacéuticos**.

El sistema tendrá como funcionalidades principales:

1. **Gestión de productos y lotes:** permitirá registrar, consultar y administrar los productos y los diferentes lotes asociados a cada uno.

2. **Entradas y salidas de inventario:** permitirá registrar los movimientos de entrada y salida de productos, actualizar las cantidades disponibles y consultar el historial de movimientos.

3. **Control de vencimientos:** permitirá identificar los lotes próximos a vencer y aquellos que ya se encuentran vencidos.

4. **Alertas de stock:** permitirá establecer niveles mínimos de existencias y generar alertas cuando la cantidad disponible de un producto se encuentre por debajo del nivel establecido.

El alcance se limitará al **control del inventario** y no incluirá funcionalidades relacionadas con ventas, compras, proveedores, facturación o contabilidad.

## Alternativas consideradas

### Alternativa 1 — Sistema de inventario general

Desarrollar un sistema de inventario que pueda ser utilizado por diferentes tipos de negocios y productos.

**Ventajas:**

- Puede adaptarse a diferentes tipos de negocios.
- Permite manejar diferentes clases de productos.

**Desventajas:**

- No contempla características particulares de los productos farmacéuticos.
- Las reglas de inventario serían más generales.
- El sistema tendría un dominio menos específico.

### Alternativa 2 — Sistema especializado en productos farmacéuticos

Desarrollar el sistema específicamente para el control del inventario de productos farmacéuticos.

**Ventajas:**

- Permite trabajar específicamente con productos y lotes.
- Permite controlar fechas de vencimiento.
- Permite establecer alertas de stock.
- Facilita la definición de reglas de negocio específicas del inventario farmacéutico.
- Permite mantener un alcance claro y delimitado.

**Desventajas:**

- El sistema estará orientado a un dominio específico.
- No todas las características de un inventario de otros sectores estarán contempladas.

## Consecuencias

### Positivas

- El sistema tendrá un dominio específico y claramente definido.
- Las funcionalidades estarán relacionadas directamente con el control del inventario.
- Se podrá realizar seguimiento de productos y lotes.
- Se podrá controlar el estado de los productos respecto a sus fechas de vencimiento.
- Se podrán identificar productos con niveles bajos de existencias.
- El alcance del proyecto será más fácil de controlar durante su desarrollo.

### Negativas

- El sistema estará orientado específicamente al inventario de productos farmacéuticos.
- No se contemplarán procesos externos al control del inventario.
- Las funcionalidades deberán mantenerse dentro del alcance definido para el proyecto.
