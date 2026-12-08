-- =====================================================================
-- 001_crear_tablas_autenticacion.sql
--
-- Crea las tablas que necesita RF-03 (bloqueo temporal de acceso por
-- intentos fallidos): rol, usuario y estado_autenticacion.
-- Modelo: sección 2.2 de docs/design/02_Diseño_de_Interacción_y_Datos.md
--
-- Se ejecuta en inventario_dev y en inventario_test (pgAdmin > Query Tool).
--
-- ATENCIÓN: el script borra primero las tablas si ya existen, para poder
-- ejecutarlo de nuevo durante el desarrollo. Se pierden los datos que
-- tengan; los datos de prueba se cargan después con los scripts de
-- database/datos-prueba/.
-- =====================================================================

BEGIN;

-- Se borran en orden inverso a sus dependencias.
DROP TABLE IF EXISTS estado_autenticacion;
DROP TABLE IF EXISTS usuario;
DROP TABLE IF EXISTS rol;

-- ---------------------------------------------------------------------
-- rol: roles del sistema. Cada usuario tiene exactamente un rol.
-- ---------------------------------------------------------------------
CREATE TABLE rol (
    rol_id      INTEGER GENERATED ALWAYS AS IDENTITY,
    nombre      VARCHAR(50)  NOT NULL,
    descripcion VARCHAR(255),

    CONSTRAINT pk_rol PRIMARY KEY (rol_id),
    CONSTRAINT ck_rol_nombre_no_vacio CHECK (btrim(nombre) <> '')
);

-- ---------------------------------------------------------------------
-- usuario: personas registradas que pueden autenticarse.
-- La contraseña se guarda solo como hash bcrypt (credencial_hash).
-- ---------------------------------------------------------------------
CREATE TABLE usuario (
    usuario_id      INTEGER GENERATED ALWAYS AS IDENTITY,
    rol_id          INTEGER      NOT NULL,
    nombre          VARCHAR(100) NOT NULL,
    nombre_usuario  VARCHAR(50)  NOT NULL,
    credencial_hash VARCHAR(100) NOT NULL,
    activo          BOOLEAN      NOT NULL DEFAULT TRUE,

    CONSTRAINT pk_usuario PRIMARY KEY (usuario_id),
    CONSTRAINT fk_usuario_rol FOREIGN KEY (rol_id) REFERENCES rol (rol_id),
    CONSTRAINT uq_usuario_nombre_usuario UNIQUE (nombre_usuario)
);

-- ---------------------------------------------------------------------
-- estado_autenticacion: contador de fallos consecutivos y fecha de fin
-- del bloqueo. Un solo registro por usuario (usuario_id es PK y FK).
-- ---------------------------------------------------------------------
CREATE TABLE estado_autenticacion (
    usuario_id        INTEGER     NOT NULL,
    intentos_fallidos INTEGER     NOT NULL DEFAULT 0,
    bloqueado_hasta   TIMESTAMPTZ,

    CONSTRAINT pk_estado_autenticacion PRIMARY KEY (usuario_id),
    CONSTRAINT fk_estado_autenticacion_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuario (usuario_id)
);

COMMIT;
