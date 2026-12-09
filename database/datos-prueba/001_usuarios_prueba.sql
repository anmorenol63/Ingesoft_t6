-- Datos de prueba para RF-03: dos roles y cinco usuarios.
-- Todos quedan activos, sin bloqueo y con el contador en 0.
-- También sirve para reiniciar los datos: borra lo que haya y vuelve a cargar.
-- Las contraseñas están guardadas como hash bcrypt (factor 10); el equipo
-- las comparte por fuera del repositorio.

BEGIN;

TRUNCATE estado_autenticacion, usuario, rol RESTART IDENTITY;

INSERT INTO rol (nombre, descripcion) VALUES
    ('Regente de farmacia',  'Responsable del inventario de la farmacia'),
    ('Auxiliar de farmacia', 'Apoya la operación diaria del inventario');

INSERT INTO usuario (rol_id, nombre, nombre_usuario, credencial_hash, activo)
SELECT r.rol_id, d.nombre, d.nombre_usuario, d.credencial_hash, TRUE
FROM (VALUES
    (1, 'Auxiliar de farmacia', 'Kevin',             'kevin',          '$2b$10$EdoiNQzwC0VMOca6IQS4mOTirMFEvDddaG69NQ/XW02LjHrKTQ6se'),
    (2, 'Auxiliar de farmacia', 'Antonio',           'antonio',        '$2b$10$b5WHYCoe8mv2toStH7zAlu8m1QbsWZ8b0KlYjucz.Oj/MeSJMM3Tm'),
    (3, 'Auxiliar de farmacia', 'Junior',            'junior',         '$2b$10$B2PWAWIoyJk/wulWPI8v2eF88qbX1/E5dewgk.oUMeSpTMWHO/PL6'),
    (4, 'Auxiliar de farmacia', 'Edgar',             'edgar',          '$2b$10$ubRRhpXYbQhe9xrrNqSlo.IfStqkqOwR3JzGMKET8MTNDNMNbXWke'),
    (5, 'Regente de farmacia',  'Usuario de prueba', 'usuario_prueba', '$2b$10$waVhjGL8IZ4z.qCRxZB8C.wGZND5yq1TIBRw4bDuTXGTfGhXDhmlG')
) AS d (orden, rol, nombre, nombre_usuario, credencial_hash)
JOIN rol r ON r.nombre = d.rol
ORDER BY d.orden;

-- Cada usuario empieza con su registro de estado limpio.
INSERT INTO estado_autenticacion (usuario_id, intentos_fallidos, bloqueado_hasta)
SELECT usuario_id, 0, NULL
FROM usuario
ORDER BY usuario_id;

COMMIT;
