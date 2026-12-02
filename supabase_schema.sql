-- 1. Crear tablas base si no existen
CREATE TABLE IF NOT EXISTS public.clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  telefono TEXT NOT NULL,
  correo TEXT,
  segmento_kmeans TEXT,
  accion_recomendada TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.vehiculos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE,
  placa TEXT UNIQUE NOT NULL,
  tipo_unidad TEXT DEFAULT 'Motocicleta',
  kilometraje INTEGER DEFAULT 0,
  marca TEXT NOT NULL,
  modelo TEXT NOT NULL,
  anio INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ordenes_servicio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_orden TEXT UNIQUE NOT NULL,
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE,
  vehiculo_id UUID REFERENCES public.vehiculos(id) ON DELETE CASCADE,
  tipo_servicio TEXT,
  tecnico_asignado TEXT,
  dias_sin_mantenimiento INTEGER DEFAULT 0,
  sintomas TEXT,
  observaciones TEXT,
  diagnostico_ia TEXT,
  probabilidad_ia NUMERIC(5,2) DEFAULT 0,
  monto_total NUMERIC(10,2) DEFAULT 0,
  detalles_json JSONB DEFAULT '[]'::jsonb,
  estado TEXT DEFAULT 'Presupuesto pendiente',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.detalle_orden (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  orden_id UUID REFERENCES public.ordenes_servicio(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  monto NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- 2. Agregar columnas si las tablas ya existían con otro esquema
ALTER TABLE public.clientes
  ADD COLUMN IF NOT EXISTS correo TEXT,
  ADD COLUMN IF NOT EXISTS segmento_kmeans TEXT,
  ADD COLUMN IF NOT EXISTS accion_recomendada TEXT;

ALTER TABLE public.vehiculos
  ADD COLUMN IF NOT EXISTS tipo_unidad TEXT DEFAULT 'Motocicleta',
  ADD COLUMN IF NOT EXISTS kilometraje INTEGER DEFAULT 0;

ALTER TABLE public.ordenes_servicio
  ADD COLUMN IF NOT EXISTS tipo_servicio TEXT,
  ADD COLUMN IF NOT EXISTS tecnico_asignado TEXT,
  ADD COLUMN IF NOT EXISTS dias_sin_mantenimiento INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sintomas TEXT,
  ADD COLUMN IF NOT EXISTS observaciones TEXT,
  ADD COLUMN IF NOT EXISTS diagnostico_ia TEXT,
  ADD COLUMN IF NOT EXISTS probabilidad_ia NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS monto_total NUMERIC(10,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS detalles_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'Presupuesto pendiente';

-- 3. Permisos de esquema, tablas y secuencias para la web
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 4. Vaciar registros de prueba y habilitar RLS abierto para la aplicación web
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
    EXECUTE 'TRUNCATE TABLE public.' || quote_ident(r.tablename) || ' RESTART IDENTITY CASCADE;';
  END LOOP;

  FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
    EXECUTE 'ALTER TABLE public.' || quote_ident(r.tablename) || ' ENABLE ROW LEVEL SECURITY;';
    EXECUTE 'DROP POLICY IF EXISTS "Acceso total web" ON public.' || quote_ident(r.tablename) || ';';
    EXECUTE 'CREATE POLICY "Acceso total web" ON public.' || quote_ident(r.tablename) || ' FOR ALL USING (true) WITH CHECK (true);';
  END LOOP;
END $$;