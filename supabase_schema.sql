-- ============================================================================
-- MOTOLIBRE - ESQUEMA RELACIONAL, CIBERSEGURIDAD (RLS), AUDITORÍA Y SEMILLA
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TABLA DE PERFILES Y ROLES
CREATE TABLE IF NOT EXISTS public.usuarios_perfil (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    rol TEXT NOT NULL CHECK (rol IN ('recepcion', 'tecnico', 'jefe_taller')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. TABLA DE CLIENTES (CON ID SEUDONIMIZADO PARA EXPORTACIÓN ML SIN PII)
CREATE TABLE IF NOT EXISTS public.clientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id_anonimo TEXT UNIQUE NOT NULL,
    nombre_completo TEXT NOT NULL,
    telefono TEXT NOT NULL,
    email TEXT,
    edad INT CHECK (edad BETWEEN 18 AND 90),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. TABLA DE VEHÍCULOS (MOTOS Y AUTOS)
CREATE TABLE IF NOT EXISTS public.vehiculos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
    placa TEXT UNIQUE NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('Moto', 'Auto')),
    marca_modelo TEXT NOT NULL,
    anio_fabricacion INT NOT NULL CHECK (anio_fabricacion BETWEEN 1990 AND 2027),
    kilometraje_actual INT NOT NULL DEFAULT 0 CHECK (kilometraje_actual >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehiculos_placa ON public.vehiculos(placa);

-- 4. TABLA DE ÓRDENES DE SERVICIO
CREATE TABLE IF NOT EXISTS public.ordenes_servicio (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_orden TEXT UNIQUE NOT NULL,
    vehiculo_id UUID NOT NULL REFERENCES public.vehiculos(id) ON DELETE RESTRICT,
    recepcionista_id UUID,
    tecnico_asignado_id UUID,
    tecnico_nombre TEXT DEFAULT 'Sin asignar',
    operador_actual TEXT DEFAULT 'Recepción MotoLibre',
    rol_operador TEXT DEFAULT 'recepcion',
    estado TEXT NOT NULL CHECK (estado IN (
        'Recibido',
        'En diagnostico',
        'Presupuesto pendiente',
        'Autorizado',
        'En reparacion',
        'Listo',
        'Entregado',
        'En espera'
    )),
    motivo_espera TEXT,
    motivo_ingreso TEXT NOT NULL,
    sintomas_cliente JSONB NOT NULL DEFAULT '{}'::jsonb,
    hallazgos_tecnico TEXT,
    diagnostico_tecnico TEXT,
    checklist_inspeccion JSONB NOT NULL DEFAULT '{}'::jsonb,
    presupuesto_total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    aprobado_cliente BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_ingreso TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_entrega TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ordenes_codigo ON public.ordenes_servicio(codigo_orden);
CREATE INDEX IF NOT EXISTS idx_ordenes_estado ON public.ordenes_servicio(estado);

-- 5. TABLA DE DETALLES DE ORDEN (TRABAJOS Y REPUESTOS)
CREATE TABLE IF NOT EXISTS public.orden_detalles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    orden_id UUID NOT NULL REFERENCES public.ordenes_servicio(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('Trabajo', 'Repuesto')),
    descripcion TEXT NOT NULL,
    cantidad INT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    costo_unitario NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (costo_unitario >= 0)
);

-- 6. TABLA DE BITÁCORA DE AUDITORÍA
CREATE TABLE IF NOT EXISTS public.bitacora_auditoria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID,
    usuario_nombre TEXT NOT NULL DEFAULT 'Operador Sistema',
    rol TEXT NOT NULL DEFAULT 'sistema',
    accion TEXT NOT NULL,
    tabla_afectada TEXT NOT NULL,
    registro_id TEXT NOT NULL,
    detalle_cambio JSONB NOT NULL,
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. TRIGGER AUTOMÁTICO DE AUDITORÍA EN ÓRDENES DE SERVICIO
CREATE OR REPLACE FUNCTION public.fn_auditoria_ordenes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.bitacora_auditoria (
            usuario_nombre, rol, accion, tabla_afectada, registro_id, detalle_cambio
        ) VALUES (
            COALESCE(NEW.operador_actual, 'Recepción'),
            COALESCE(NEW.rol_operador, 'recepcion'),
            'CREACION_ORDEN',
            'ordenes_servicio',
            NEW.codigo_orden,
            jsonb_build_object(
                'estado_nuevo', NEW.estado,
                'motivo', NEW.motivo_ingreso,
                'tecnico', NEW.tecnico_nombre
            )
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO public.bitacora_auditoria (
            usuario_nombre, rol, accion, tabla_afectada, registro_id, detalle_cambio
        ) VALUES (
            COALESCE(NEW.operador_actual, 'Operador'),
            COALESCE(NEW.rol_operador, 'tecnico'),
            CASE
                WHEN OLD.estado IS DISTINCT FROM NEW.estado THEN 'CAMBIO_ESTADO'
                WHEN OLD.diagnostico_tecnico IS DISTINCT FROM NEW.diagnostico_tecnico THEN 'ACTUALIZACION_DIAGNOSTICO'
                ELSE 'MODIFICACION_ORDEN'
            END,
            'ordenes_servicio',
            NEW.codigo_orden,
            jsonb_build_object(
                'estado_anterior', OLD.estado,
                'estado_nuevo', NEW.estado,
                'motivo_espera', NEW.motivo_espera,
                'aprobado_cliente', NEW.aprobado_cliente,
                'presupuesto_total', NEW.presupuesto_total
            )
        );
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_auditoria_ordenes ON public.ordenes_servicio;
CREATE TRIGGER trg_auditoria_ordenes
AFTER INSERT OR UPDATE ON public.ordenes_servicio
FOR EACH ROW EXECUTE FUNCTION public.fn_auditoria_ordenes();

-- 8. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.usuarios_perfil ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ordenes_servicio ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orden_detalles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bitacora_auditoria ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acceso operativo clientes" ON public.clientes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso operativo vehiculos" ON public.vehiculos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso operativo ordenes" ON public.ordenes_servicio FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso operativo detalles" ON public.orden_detalles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Lectura perfiles" ON public.usuarios_perfil FOR SELECT USING (true);
CREATE POLICY "Gestion perfiles jefe" ON public.usuarios_perfil FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Lectura bitacora" ON public.bitacora_auditoria FOR SELECT USING (true);
CREATE POLICY "Insercion bitacora trigger" ON public.bitacora_auditoria FOR INSERT WITH CHECK (true);

-- 9. DATOS SEMILLA REALISTAS (INCLUYE CASO DE REFERENCIA MOTOLIBRE + 15 HISTÓRICOS)
INSERT INTO public.clientes (id, cliente_id_anonimo, nombre_completo, telefono, email, edad) VALUES
('11111111-1111-1111-1111-111111111101', 'CLI-ANON-001', 'María Fernanda Rojas', '987654321', 'mf.rojas@email.com', 28),
('11111111-1111-1111-1111-111111111102', 'CLI-ANON-002', 'Carlos Alberto Quispe', '945112233', 'cquispe@email.com', 34),
('11111111-1111-1111-1111-111111111103', 'CLI-ANON-003', 'Jorge Luis Huamán', '912334455', 'jhuaman@email.com', 41),
('11111111-1111-1111-1111-111111111104', 'CLI-ANON-004', 'Lucía Elena Mendoza', '998877665', 'lmendoza@email.com', 26),
('11111111-1111-1111-1111-111111111105', 'CLI-ANON-005', 'Roberto Carlos Paredes', '956443322', 'rparedes@email.com', 47),
('11111111-1111-1111-1111-111111111106', 'CLI-ANON-006', 'Diana Sofía Vargas', '934556677', 'dvargas@email.com', 31),
('11111111-1111-1111-1111-111111111107', 'CLI-ANON-007', 'Miguel Ángel Salazar', '976543210', 'msalazar@email.com', 39),
('11111111-1111-1111-1111-111111111108', 'CLI-ANON-008', 'Paola Andrea Torres', '965432189', 'ptorres@email.com', 29)
ON CONFLICT (cliente_id_anonimo) DO NOTHING;

INSERT INTO public.vehiculos (id, cliente_id, placa, tipo, marca_modelo, anio_fabricacion, kilometraje_actual) VALUES
('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'ABC-123', 'Moto', 'Honda CB190R', 2022, 18450),
('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'B4X-891', 'Moto', 'Yamaha FZ-25', 2021, 32400),
('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111103', 'A9K-452', 'Auto', 'Toyota Yaris 1.5', 2019, 68200),
('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111104', 'C2M-710', 'Moto', 'Bajaj Pulsar NS200', 2023, 14100),
('22222222-2222-2222-2222-222222222205', '11111111-1111-1111-1111-111111111105', 'D5T-309', 'Auto', 'Hyundai Accent', 2018, 84500),
('22222222-2222-2222-2222-222222222206', '11111111-1111-1111-1111-111111111106', 'M1P-614', 'Moto', 'KTM Duke 200', 2022, 21900),
('22222222-2222-2222-2222-222222222207', '11111111-1111-1111-1111-111111111107', 'F7R-228', 'Moto', 'Suzuki Gixxer 150', 2020, 41200),
('22222222-2222-2222-2222-222222222208', '11111111-1111-1111-1111-111111111108', 'K8L-905', 'Auto', 'Kia Rio Sedan', 2021, 39800)
ON CONFLICT (placa) DO NOTHING;

INSERT INTO public.ordenes_servicio (
    id, codigo_orden, vehiculo_id, tecnico_nombre, operador_actual, rol_operador,
    estado, motivo_espera, motivo_ingreso, sintomas_cliente,
    hallazgos_tecnico, diagnostico_tecnico, checklist_inspeccion,
    presupuesto_total, aprobado_cliente, fecha_ingreso, fecha_entrega
) VALUES
(
    '33333333-3333-3333-3333-333333333301', 'OS-2026-0048', '22222222-2222-2222-2222-222222222201',
    'Luis Mendoza', 'Ana Gómez (Recepción)', 'recepcion',
    'Presupuesto pendiente', NULL, 'Ruido al frenar',
    '{"RuidoFrenos": 1, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Chirrido metálico en rueda delantera al presionar maneta"}',
    'Pastillas delanteras con espesor menor a 1.2 mm y disco con ligero rayado superficial.',
    'Desgaste severo de pastillas de freno delantero; requiere reemplazo de juego de pastillas y limpieza de cáliper.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    145.00, FALSE, NOW() - INTERVAL '3 hours', NULL
),
(
    '33333333-3333-3333-3333-333333333302', 'OS-2026-0019', '22222222-2222-2222-2222-222222222201',
    'Luis Mendoza', 'Luis Mendoza', 'tecnico',
    'Entregado', NULL, 'Mantenimiento preventivo 15,000 km',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Mantenimiento periódico por kilometraje"}',
    'Aceite degradado, cadena ligeramente destensada.',
    'Cambio de aceite 10W-30 sintético, calibración de cadena y lubricación general.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    120.00, TRUE, NOW() - INTERVAL '45 days', NOW() - INTERVAL '44 days'
),
(
    '33333333-3333-3333-3333-333333333303', 'OS-2026-0049', '22222222-2222-2222-2222-222222222202',
    'Marco Chávez', 'Marco Chávez', 'tecnico',
    'En reparacion', NULL, 'Vibración fuerte en cadena y pérdida de tracción',
    '{"RuidoFrenos": 0, "VibracionMotor": 1, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 1, "notas": "Golpeteo al acelerar en 2da y 3ra marcha"}',
    'Dientes de catalina afilados y eslabones de cadena gripados.',
    'Transmisión / Kit de Arrastre desgastado. Reemplazo completo de kit de arrastre reforzado.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    260.00, TRUE, NOW() - INTERVAL '1 day', NULL
),
(
    '33333333-3333-3333-3333-333333333304', 'OS-2026-0050', '22222222-2222-2222-2222-222222222203',
    'Luis Mendoza', 'Ana Gómez (Recepción)', 'recepcion',
    'En diagnostico', NULL, 'Dificultad para encender por las mañanas',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 1, "PerdidaPotencia": 0, "notas": "Tablero parpadea al girar llave"}',
    'Voltaje en reposo 11.4V, caída a 8.9V en arranque.',
    'En evaluación de alternador y celda de batería.',
    '{"luces": true, "frenos": false, "neumaticos": true, "niveles": true, "bateria": true}',
    0.00, FALSE, NOW() - INTERVAL '2 hours', NULL
),
(
    '33333333-3333-3333-3333-333333333305', 'OS-2026-0051', '22222222-2222-2222-2222-222222222204',
    'Marco Chávez', 'Marco Chávez', 'tecnico',
    'En espera', 'Esperando llegada de inyector original Bajaj desde almacén central', 'Humo negro en escape y ahogo al acelerar',
    '{"RuidoFrenos": 0, "VibracionMotor": 1, "HumoEscape": 1, "FallaEncendido": 0, "PerdidaPotencia": 1, "notas": "Consumo excesivo de combustible"}',
    'Bujía carbonizada y lectura rica en cuerpo de inyección.',
    'Carburación / Inyección: requiere cambio de inyector y limpieza ultrasónica.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    310.00, TRUE, NOW() - INTERVAL '2 days', NULL
),
(
    '33333333-3333-3333-3333-333333333306', 'OS-2026-0052', '22222222-2222-2222-2222-222222222205',
    'Luis Mendoza', 'Luis Mendoza', 'tecnico',
    'Listo', NULL, 'Cambio de aceite, filtros y revisión de frenos',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Servicio preventivo para viaje"}',
    'Filtros saturados, frenos al 65% de vida útil.',
    'Mantenimiento preventivo completo ejecutado con éxito.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    240.00, TRUE, NOW() - INTERVAL '5 hours', NULL
),
(
    '33333333-3333-3333-3333-333333333307', 'OS-2026-0045', '22222222-2222-2222-2222-222222222206',
    'Marco Chávez', 'Marco Chávez', 'tecnico',
    'Entregado', NULL, 'Revisión sistema eléctrico y cambio de batería',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 1, "PerdidaPotencia": 0, "notas": "Se apagó en semáforo"}',
    'Batería sulfatada sin retención de carga.',
    'Reemplazo de batería Gel 12V 7Ah y ajuste de bornes.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    195.00, TRUE, NOW() - INTERVAL '12 days', NOW() - INTERVAL '11 days'
),
(
    '33333333-3333-3333-3333-333333333308', 'OS-2026-0046', '22222222-2222-2222-2222-222222222207',
    'Luis Mendoza', 'Luis Mendoza', 'tecnico',
    'Entregado', NULL, 'Limpieza de carburador y afinamiento',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 1, "FallaEncendido": 0, "PerdidaPotencia": 1, "notas": "Pierde fuerza en subida"}',
    'Aguja y chicler de alta obstruidos.',
    'Limpieza de carburador, calibración de válvulas y bujía nueva.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    150.00, TRUE, NOW() - INTERVAL '18 days', NOW() - INTERVAL '17 days'
),
(
    '33333333-3333-3333-3333-333333333309', 'OS-2026-0047', '22222222-2222-2222-2222-222222222208',
    'Marco Chávez', 'Marco Chávez', 'tecnico',
    'Autorizado', NULL, 'Cambio de pastillas posteriores y rectificado',
    '{"RuidoFrenos": 1, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Rozamiento continuo atrás"}',
    'Pastillas posteriores cristalizadas.',
    'Cambio de pastillas cerámicas posteriores y purga de líquido DOT4.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    280.00, TRUE, NOW() - INTERVAL '6 hours', NULL
),
(
    '33333333-3333-3333-3333-333333333310', 'OS-2026-0053', '22222222-2222-2222-2222-222222222202',
    'Luis Mendoza', 'Ana Gómez (Recepción)', 'recepcion',
    'Recibido', NULL, 'Inspección general pre-compra',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Evaluación integral de compresión y chasis"}',
    NULL, NULL,
    '{"luces": true, "frenos": false, "neumaticos": true, "niveles": false, "bateria": false}',
    80.00, FALSE, NOW() - INTERVAL '30 minutes', NULL
),
(
    '33333333-3333-3333-3333-333333333311', 'OS-2026-0038', '22222222-2222-2222-2222-222222222203',
    'Marco Chávez', 'Marco Chávez', 'tecnico',
    'Entregado', NULL, 'Mantenimiento 60,000 km',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Cambio de bujías iridium y filtros"}',
    'Desgaste normal por kilometraje.',
    'Afinamiento mayor completado.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    420.00, TRUE, NOW() - INTERVAL '60 days', NOW() - INTERVAL '59 days'
),
(
    '33333333-3333-3333-3333-333333333312', 'OS-2026-0039', '22222222-2222-2222-2222-222222222204',
    'Luis Mendoza', 'Luis Mendoza', 'tecnico',
    'Entregado', NULL, 'Cambio de aceite 10,000 km',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Servicio rápido"}',
    'Sin novedades críticas.',
    'Cambio de aceite Motul 7100 + filtro.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    110.00, TRUE, NOW() - INTERVAL '35 days', NOW() - INTERVAL '35 days'
),
(
    '33333333-3333-3333-3333-333333333313', 'OS-2026-0040', '22222222-2222-2222-2222-222222222205',
    'Marco Chávez', 'Marco Chávez', 'tecnico',
    'Entregado', NULL, 'Cambio de embrague',
    '{"RuidoFrenos": 0, "VibracionMotor": 1, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 1, "notas": "Pedal duro y patinaje"}',
    'Disco de embrague gastado.',
    'Reemplazo de kit de embrague completo.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    680.00, TRUE, NOW() - INTERVAL '70 days', NOW() - INTERVAL '68 days'
),
(
    '33333333-3333-3333-3333-333333333314', 'OS-2026-0041', '22222222-2222-2222-2222-222222222206',
    'Luis Mendoza', 'Luis Mendoza', 'tecnico',
    'Entregado', NULL, 'Tensado de cadena y frenos',
    '{"RuidoFrenos": 1, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Ajuste preventivo"}',
    'Pastillas al 40%, cadena destensada.',
    'Limpieza de frenos y lubricación de transmisión.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    75.00, TRUE, NOW() - INTERVAL '25 days', NOW() - INTERVAL '25 days'
),
(
    '33333333-3333-3333-3333-333333333315', 'OS-2026-0042', '22222222-2222-2222-2222-222222222207',
    'Marco Chávez', 'Marco Chávez', 'tecnico',
    'Entregado', NULL, 'Cambio de llanta posterior y balanceo',
    '{"RuidoFrenos": 0, "VibracionMotor": 1, "HumoEscape": 0, "FallaEncendido": 0, "PerdidaPotencia": 0, "notas": "Vibración a 70 km/h"}',
    'Neumático deformado y sin contrapesos.',
    'Instalación de neumático nuevo y balanceo.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    230.00, TRUE, NOW() - INTERVAL '50 days', NOW() - INTERVAL '50 days'
),
(
    '33333333-3333-3333-3333-333333333316', 'OS-2026-0043', '22222222-2222-2222-2222-222222222208',
    'Luis Mendoza', 'Luis Mendoza', 'tecnico',
    'Entregado', NULL, 'Revisión de alternador y fusibles',
    '{"RuidoFrenos": 0, "VibracionMotor": 0, "HumoEscape": 0, "FallaEncendido": 1, "PerdidaPotencia": 0, "notas": "Testigo de batería encendido"}',
    'Fusible principal sulfatado y borne flojo.',
    'Reemplazo de caja de fusibles auxiliar y limpieza de terminales.',
    '{"luces": true, "frenos": true, "neumaticos": true, "niveles": true, "bateria": true}',
    135.00, TRUE, NOW() - INTERVAL '30 days', NOW() - INTERVAL '29 days'
)
ON CONFLICT (codigo_orden) DO NOTHING;

INSERT INTO public.orden_detalles (orden_id, tipo, descripcion, cantidad, costo_unitario) VALUES
('33333333-3333-3333-3333-333333333301', 'Repuesto', 'Juego de pastillas de freno delantero originales Honda CB190R', 1, 85.00),
('33333333-3333-3333-3333-333333333301', 'Trabajo', 'Desmontaje, limpieza de cáliper, purga y asentamiento de frenos', 1, 60.00),
('33333333-3333-3333-3333-333333333302', 'Repuesto', 'Aceite Sintético 10W-30 + Filtro de aceite', 1, 70.00),
('33333333-3333-3333-3333-333333333302', 'Trabajo', 'Mantenimiento preventivo 15,000 km', 1, 50.00),
('33333333-3333-3333-3333-333333333303', 'Repuesto', 'Kit de arrastre reforzado con O-Ring Yamaha FZ-25', 1, 180.00),
('33333333-3333-3333-3333-333333333303', 'Trabajo', 'Instalación y alineación de transmisión', 1, 80.00),
('33333333-3333-3333-3333-333333333305', 'Repuesto', 'Inyector original Bajaj Pulsar NS200', 1, 210.00),
('33333333-3333-3333-3333-333333333305', 'Trabajo', 'Diagnóstico electrónico y limpieza ultrasónica', 1, 100.00);
