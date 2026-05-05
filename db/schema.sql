-- =============================================================================
-- Esquema PostgreSQL — Panel Estudio ARQ / Agente Hermes
-- Uso: npm run db:apply  (ejecuta con la conexión directa DATABASE_URL)
-- Requiere: PostgreSQL 14+  (Supabase)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Función + trigger: updated_at automático
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION app_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- proyectos
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS proyectos (
  id               BIGSERIAL PRIMARY KEY,
  nombre           TEXT NOT NULL,
  cliente          TEXT NOT NULL,
  inicio           DATE,
  fin              DATE,
  status           TEXT NOT NULL DEFAULT 'activo'
                     CHECK (status IN ('activo', 'pausado', 'terminado')),
  avance           SMALLINT NOT NULL DEFAULT 0
                     CHECK (avance >= 0 AND avance <= 100),
  presupuesto      NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (presupuesto >= 0),
  ingreso_esperado NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (ingreso_esperado >= 0),
  notas            TEXT,
  archivado        BOOLEAN NOT NULL DEFAULT false,
  fecha_archivado  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_proyectos_updated_at ON proyectos;
CREATE TRIGGER trg_proyectos_updated_at
  BEFORE UPDATE ON proyectos
  FOR EACH ROW EXECUTE FUNCTION app_set_updated_at();

-- -----------------------------------------------------------------------------
-- gastos
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS gastos (
  id          BIGSERIAL PRIMARY KEY,
  proyecto_id BIGINT NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  cat         TEXT NOT NULL DEFAULT 'otros'
                CHECK (cat IN ('mano_obra', 'materiales', 'otros')),
  descripcion TEXT NOT NULL,
  monto       NUMERIC(14, 2) NOT NULL CHECK (monto >= 0),
  moneda      TEXT NOT NULL DEFAULT 'MXN',
  fecha       DATE NOT NULL,
  factura     TEXT NOT NULL DEFAULT '',
  comprobante TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_gastos_updated_at ON gastos;
CREATE TRIGGER trg_gastos_updated_at
  BEFORE UPDATE ON gastos
  FOR EACH ROW EXECUTE FUNCTION app_set_updated_at();

CREATE INDEX IF NOT EXISTS idx_gastos_proyecto ON gastos(proyecto_id);
CREATE INDEX IF NOT EXISTS idx_gastos_fecha    ON gastos(fecha);

-- -----------------------------------------------------------------------------
-- cobros
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cobros (
  id          BIGSERIAL PRIMARY KEY,
  proyecto_id BIGINT NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  concepto    TEXT NOT NULL,
  monto       NUMERIC(14, 2) NOT NULL CHECK (monto >= 0),
  moneda      TEXT NOT NULL DEFAULT 'MXN',
  fecha       DATE NOT NULL,
  cobrado     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_cobros_updated_at ON cobros;
CREATE TRIGGER trg_cobros_updated_at
  BEFORE UPDATE ON cobros
  FOR EACH ROW EXECUTE FUNCTION app_set_updated_at();

CREATE INDEX IF NOT EXISTS idx_cobros_proyecto ON cobros(proyecto_id);
CREATE INDEX IF NOT EXISTS idx_cobros_fecha    ON cobros(fecha);

-- -----------------------------------------------------------------------------
-- tareas
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tareas (
  id          BIGSERIAL PRIMARY KEY,
  proyecto_id BIGINT NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  nombre      TEXT NOT NULL,
  hecha       BOOLEAN NOT NULL DEFAULT false,
  fecha       DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_tareas_updated_at ON tareas;
CREATE TRIGGER trg_tareas_updated_at
  BEFORE UPDATE ON tareas
  FOR EACH ROW EXECUTE FUNCTION app_set_updated_at();

CREATE INDEX IF NOT EXISTS idx_tareas_proyecto ON tareas(proyecto_id);

-- -----------------------------------------------------------------------------
-- Columnas para bases ya creadas (ejecutar en Supabase SQL Editor si aplica)
-- -----------------------------------------------------------------------------
ALTER TABLE gastos ADD COLUMN IF NOT EXISTS moneda TEXT NOT NULL DEFAULT 'MXN';
ALTER TABLE cobros ADD COLUMN IF NOT EXISTS moneda TEXT NOT NULL DEFAULT 'MXN';
