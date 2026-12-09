-- Escenarios para probar RF-03 sin esperar los cinco minutos del bloqueo.
-- Se ejecuta después de 001_usuarios_prueba.sql, solo cuando hacen falta estos casos.
-- Para volver al estado limpio, se ejecuta otra vez 001_usuarios_prueba.sql.
--
--   kevin          -> 4 fallos: el siguiente fallo activa el bloqueo (CA-01)
--   antonio        -> sin cambios: inicio de sesión exitoso (CA-05)
--   junior         -> bloqueo vigente por 5 minutos (CA-03, CA-07)
--   edgar          -> bloqueo vencido hace 1 minuto (CA-02, CA-04, CA-08)
--   usuario_prueba -> cuenta inactiva (CA-09)

BEGIN;

UPDATE estado_autenticacion e
SET intentos_fallidos = 4, bloqueado_hasta = NULL
FROM usuario u
WHERE u.usuario_id = e.usuario_id AND u.nombre_usuario = 'kevin';

UPDATE estado_autenticacion e
SET intentos_fallidos = 5, bloqueado_hasta = now() + interval '5 minutes'
FROM usuario u
WHERE u.usuario_id = e.usuario_id AND u.nombre_usuario = 'junior';

UPDATE estado_autenticacion e
SET intentos_fallidos = 5, bloqueado_hasta = now() - interval '1 minute'
FROM usuario u
WHERE u.usuario_id = e.usuario_id AND u.nombre_usuario = 'edgar';

UPDATE usuario
SET activo = FALSE
WHERE nombre_usuario = 'usuario_prueba';

COMMIT;
