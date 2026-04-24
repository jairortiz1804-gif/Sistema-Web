-- =====================================================================
-- SEED DATA — Datos iniciales para arrancar el sistema
-- =====================================================================
-- Incluye: 1 contrato, 5 técnicos + 1 administrador (según wireframes),
-- 4 equipos UPS y 26 ítems del checklist en 4 categorías.
-- Los hashes de contraseña corresponden a: "Crisma2026"
-- Generados con bcrypt cost=10. Cambiarlos en producción.
-- =====================================================================

USE sistema_ups_hgm;

-- ---------------------------------------------------------------------
-- CONTRATO ACTIVO
-- ---------------------------------------------------------------------
INSERT INTO contratos (numero, cliente, empresa, fecha_inicio, fecha_fin, activo) VALUES
('HGMEL-INVN-0417-2025', 'Hospital General de México "Dr. Eduardo Liceaga"',
 'CRISMA Ingeniería', '2025-04-17', '2026-04-16', 1);

-- ---------------------------------------------------------------------
-- USUARIOS (pass = Crisma2026)
-- Nota: ejecuta el script backend/scripts/generarHashPassword.js
-- si necesitas generar nuevos hashes.
-- ---------------------------------------------------------------------
INSERT INTO usuarios (nombre, usuario, password_hash, rol, iniciales) VALUES
-- Administrador
('Lozano Zavala Ramón',        'lozano.ramon',      '$2b$10$u8KKljL.F3vLDAKQZ2H/y.pH6wNlAZ1m9nqJXfRNjXcb4tVkDjOY2', 'administrador', 'LR'),
-- Técnicos
('Caballero Angulo Alma Areli','caballero.alma',    '$2b$10$u8KKljL.F3vLDAKQZ2H/y.pH6wNlAZ1m9nqJXfRNjXcb4tVkDjOY2', 'tecnico', 'CA'),
('Hernández Ortiz Irving Jair','hernandez.irving',  '$2b$10$u8KKljL.F3vLDAKQZ2H/y.pH6wNlAZ1m9nqJXfRNjXcb4tVkDjOY2', 'tecnico', 'HI'),
('Hernández Zárate Yazmin Oralia','hernandez.yazmin','$2b$10$u8KKljL.F3vLDAKQZ2H/y.pH6wNlAZ1m9nqJXfRNjXcb4tVkDjOY2', 'tecnico', 'HZ'),
('Herrera Velázquez Christian','herrera.christian', '$2b$10$u8KKljL.F3vLDAKQZ2H/y.pH6wNlAZ1m9nqJXfRNjXcb4tVkDjOY2', 'tecnico', 'HC'),
('Herrera Velázquez Mario',    'herrera.mario',     '$2b$10$u8KKljL.F3vLDAKQZ2H/y.pH6wNlAZ1m9nqJXfRNjXcb4tVkDjOY2', 'tecnico', 'HM');

-- ---------------------------------------------------------------------
-- EQUIPOS UPS (según wireframe del catálogo)
-- ---------------------------------------------------------------------
INSERT INTO ups_equipos (id, modelo, marca, numero_serie, kva, area, ubicacion, tipo_ups, contrato_id, activo) VALUES
('U-310', 'S6ULSERIE S2225', 'GE',       'P2300-2114-B395D', 225.00, 'Torre Quirúrgica', 'Planta baja · Cuarto eléctrico 1', 'Doble conversión online', 1, 1),
('U-210', 'Galaxy 3500',     'APC',      'A210-0032-C',       80.00, 'Urgencias',        'Planta baja · Cuarto eléctrico 2', 'Doble conversión online', 1, 1),
('U-405', '9355',            'Eaton',    'E405-1190-D',      160.00, 'UCI',              'Piso 4 · Cuarto eléctrico 1',      'Doble conversión online', 1, 1),
('U-120', 'Easy UPS 3M',     'Schneider','S120-0890-A',       60.00, 'Laboratorio',      'Piso 1 · Cuarto eléctrico 3',      'Line-interactive',        1, 1);

-- ---------------------------------------------------------------------
-- CATEGORÍAS DEL CHECKLIST (según RF-007)
-- ---------------------------------------------------------------------
INSERT INTO checklist_categorias (id, nombre, orden, activo) VALUES
(1, 'Actividades generales', 1, 1),
(2, 'Pruebas eléctricas',    2, 1),
(3, 'Componentes',           3, 1),
(4, 'Banco de baterías',     4, 1);

-- ---------------------------------------------------------------------
-- ÍTEMS DEL CHECKLIST (26 ítems en total — según RF-007)
-- ---------------------------------------------------------------------
-- Actividades generales (8 ítems)
INSERT INTO checklist_items (categoria_id, descripcion, orden, activo) VALUES
(1, 'Limpieza general del equipo',          1, 1),
(1, 'Revisión de tornillería y sujeciones', 2, 1),
(1, 'Revisión de conectores y terminales',  3, 1),
(1, 'Revisión de cableado interno',         4, 1),
(1, 'Revisión de ventilación del equipo',   5, 1),
(1, 'Revisión de estado físico del gabinete',6, 1),
(1, 'Verificación de etiquetado',           7, 1),
(1, 'Registro de temperatura ambiental',    8, 1);

-- Pruebas eléctricas (7 ítems)
INSERT INTO checklist_items (categoria_id, descripcion, orden, activo) VALUES
(2, 'Medición de voltaje de entrada',       1, 1),
(2, 'Medición de voltaje de salida',        2, 1),
(2, 'Medición de corriente de entrada',     3, 1),
(2, 'Medición de corriente de salida',      4, 1),
(2, 'Verificación de frecuencia',           5, 1),
(2, 'Prueba de transferencia a baterías',   6, 1),
(2, 'Prueba de bypass estático',            7, 1);

-- Componentes (6 ítems)
INSERT INTO checklist_items (categoria_id, descripcion, orden, activo) VALUES
(3, 'Revisión del rectificador',            1, 1),
(3, 'Revisión del inversor',                2, 1),
(3, 'Revisión del conmutador electrónico',  3, 1),
(3, 'Revisión del panel de control/display',4, 1),
(3, 'Revisión de filtros de entrada/salida',5, 1),
(3, 'Revisión del sistema de alarmas',      6, 1);

-- Banco de baterías (5 ítems)
INSERT INTO checklist_items (categoria_id, descripcion, orden, activo) VALUES
(4, 'Inspección visual de las baterías',    1, 1),
(4,'Medición de voltaje por batería',       2, 1),
(4, 'Medición de voltaje del banco completo',3, 1),
(4, 'Revisión de conexiones del banco',     4, 1),
(4, 'Prueba de autonomía del banco',        5, 1);
