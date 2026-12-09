-- Tablas para RF-03: rol, usuario y estado_autenticacion.
-- Basado en el modelo de la sección 2.2 del diseño de interacción y datos.
-- Lo ejecutamos en inventario_dev y en inventario_test.
-- Borra las tablas si ya existen, así se puede volver a correr sin problema
-- (los datos de prueba se cargan aparte, desde database/datos-prueba/).

BEGIN;

DROP TABLE IF EXISTS estado_autenticacion;
DROP TABLE IF EXISTS usuario;
DROP TABLE IF EXISTS rol;

-- Roles del sistema. Cada usuario tiene un rol.
CREATE TABLE rol (
    rol_id      INTEGER GENERATED ALWAYS AS IDENTITY,
    nombre      VARCHAR(50)  NOT NULL,
    descripcion VARCHAR(255),

    CONSTRAINT pk_rol PRIMARY KEY (rol_id),
    CONSTRAINT ck_rol_nombre_no_vacio CHECK (btrim(nombre) <> '')
);

-- Usuarios que pueden iniciar sesión.
-- credencial_hash guarda el hash de bcrypt, nunca la contraseña.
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

-- Intentos fallidos y fin del bloqueo de cada usuario (un registro por usuario).
CREATE TABLE estado_autenticacion (
    usuario_id        INTEGER     NOT NULL,
    intentos_fallidos INTEGER     NOT NULL DEFAULT 0,
    bloqueado_hasta   TIMESTAMPTZ,

    CONSTRAINT pk_estado_autenticacion PRIMARY KEY (usuario_id),
    CONSTRAINT fk_estado_autenticacion_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuario (usuario_id),

    -- El contador va de 0 a 5 (MAX_INTENTOS_FALLIDOS).
    CONSTRAINT ck_estado_autenticacion_intentos_rango
        CHECK (intentos_fallidos BETWEEN 0 AND 5),

    -- Con menos de 5 fallos no hay fecha de bloqueo; con 5 sí debe haberla.
    CONSTRAINT ck_estado_autenticacion_bloqueo_coherente
        CHECK (
            (intentos_fallidos < 5 AND bloqueado_hasta IS NULL)
            OR
            (intentos_fallidos = 5 AND bloqueado_hasta IS NOT NULL)
        )
);

COMMIT;
