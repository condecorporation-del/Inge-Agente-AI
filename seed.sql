-- Generado por scripts/seed-db.mjs (no ejecuta conexión a DB).
-- Orden: proyectos → gastos → cobros → tareas.

INSERT INTO proyectos (id, nombre, cliente, inicio, fin, status, avance, presupuesto, ingreso_esperado, notas, archivado, fecha_archivado) VALUES (1, 'Casa Habitación García', 'Familia García', '2025-01-15', '2025-07-30', 'activo', 65, 1000000.00, 1300000.00, 'Lote en Pedregal · 3 recámaras · alberca', false, NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO proyectos (id, nombre, cliente, inicio, fin, status, avance, presupuesto, ingreso_esperado, notas, archivado, fecha_archivado) VALUES (2, 'Oficinas Nextel · Piso 4-5', 'Nextel Corp', '2025-02-01', '2025-05-31', 'activo', 30, 320000.00, 450000.00, 'Edificio corporativo · acceso con credencial', false, NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO proyectos (id, nombre, cliente, inicio, fin, status, avance, presupuesto, ingreso_esperado, notas, archivado, fecha_archivado) VALUES (3, 'Bodega Industrial Valle', 'Logística Valle SA', '2025-03-01', '2025-12-01', 'activo', 10, 1200000.00, 1600000.00, 'Nave industrial 2,000 m²', false, NULL) ON CONFLICT (id) DO NOTHING;

INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (10001, 1, 'materiales', 'Cemento Portland', 8000.00, 'MXN', '2025-01-20', 'FAC-001', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (10002, 1, 'materiales', 'Varilla 3/8"', 10000.00, 'MXN', '2025-02-10', 'FAC-002', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (10003, 1, 'mano_obra', 'Cuadrilla albañilería', 200000.00, 'MXN', '2025-02-28', 'NOM-001', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (10004, 1, 'materiales', 'Block y arena', 45000.00, 'MXN', '2025-03-10', 'FAC-003', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (10005, 1, 'mano_obra', 'Jornales marzo', 80000.00, 'MXN', '2025-03-31', 'NOM-002', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (10006, 1, 'otros', 'Permisos municipales', 12000.00, 'MXN', '2025-04-05', 'REC-001', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (20001, 2, 'materiales', 'Drywall y plafón', 42000.00, 'MXN', '2025-02-15', 'FAC-010', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (20002, 2, 'mano_obra', 'Instalación eléctrica', 28000.00, 'MXN', '2025-03-20', 'NOM-003', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (20003, 2, 'materiales', 'Pintura y accesorios', 18000.00, 'MXN', '2025-04-10', 'FAC-011', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (30001, 3, 'materiales', 'Trazo y preliminares', 35000.00, 'MXN', '2025-03-10', 'FAC-020', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (30002, 3, 'otros', 'Estudio de suelo', 22000.00, 'MXN', '2025-03-20', 'FAC-021', NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (30003, 3, 'mano_obra', 'Excavación', 55000.00, 'MXN', '2025-04-15', 'NOM-004', NULL) ON CONFLICT (id) DO NOTHING;

INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (10001, 1, 'Anticipo 30%', 390000.00, 'MXN', '2025-01-15', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (10002, 1, 'Estimación 1 (40%)', 260000.00, 'MXN', '2025-03-01', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (10003, 1, 'Estimación 2 (60%)', 260000.00, 'MXN', '2025-05-01', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (10004, 1, 'Liquidación final', 390000.00, 'MXN', '2025-07-30', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (20001, 2, 'Anticipo 30%', 135000.00, 'MXN', '2025-02-01', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (20002, 2, 'Estimación 1', 157500.00, 'MXN', '2025-04-15', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (20003, 2, 'Liquidación', 157500.00, 'MXN', '2025-05-31', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (30001, 3, 'Anticipo 30%', 480000.00, 'MXN', '2025-03-01', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (30002, 3, 'Estimación 1', 373333.00, 'MXN', '2025-07-01', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (30003, 3, 'Estimación 2', 373333.00, 'MXN', '2025-10-01', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (30004, 3, 'Liquidación', 373334.00, 'MXN', '2025-12-01', false) ON CONFLICT (id) DO NOTHING;

INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (10001, 1, 'Diseño y planos', true, '2025-01-20') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (10002, 1, 'Permisos de construcción', true, '2025-02-05') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (10003, 1, 'Cimentación', true, '2025-03-01') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (10004, 1, 'Estructura y muros', false, '2025-05-01') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (10005, 1, 'Instalaciones eléctricas e hidrosanitarias', false, '2025-06-01') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (10006, 1, 'Acabados interiores y exteriores', false, '2025-07-01') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (20001, 2, 'Levantamiento y diseño', true, '2025-02-10') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (20002, 2, 'Demolición selectiva', true, '2025-02-28') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (20003, 2, 'Instalaciones', false, '2025-04-10') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (20004, 2, 'Acabados y pintura', false, '2025-05-15') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (30001, 3, 'Diseño estructural', true, '2025-03-15') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (30002, 3, 'Trazo y excavación', false, '2025-05-01') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (30003, 3, 'Cimentación', false, '2025-06-15') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (30004, 3, 'Estructura metálica', false, '2025-08-01') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (30005, 3, 'Cubierta y cerramiento', false, '2025-10-01') ON CONFLICT (id) DO NOTHING;
INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (30006, 3, 'Instalaciones y acabados', false, '2025-11-15') ON CONFLICT (id) DO NOTHING;

-- Ajustar secuencias tras inserts con id explícito
SELECT setval(pg_get_serial_sequence('proyectos', 'id'), COALESCE((SELECT MAX(id) FROM proyectos), 1), true);
SELECT setval(pg_get_serial_sequence('gastos', 'id'), COALESCE((SELECT MAX(id) FROM gastos), 1), true);
SELECT setval(pg_get_serial_sequence('cobros', 'id'), COALESCE((SELECT MAX(id) FROM cobros), 1), true);
SELECT setval(pg_get_serial_sequence('tareas', 'id'), COALESCE((SELECT MAX(id) FROM tareas), 1), true);