-- Users / roles
CREATE TABLE IF NOT EXISTS users (
  username TEXT PRIMARY KEY,
  password_sha256 TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('tech', 'senior', 'admin')),
  display_name TEXT NOT NULL
);

-- PM schedule fields on devices
ALTER TABLE devices ADD COLUMN IF NOT EXISTS last_pm_at TIMESTAMPTZ;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS next_pm_due DATE;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS pm_interval_days INT NOT NULL DEFAULT 90;

-- Calibration / inspection passes
CREATE TABLE IF NOT EXISTS device_passes (
  id BIGSERIAL PRIMARY KEY,
  device_id BIGINT NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  pass_type TEXT NOT NULL CHECK (pass_type IN ('calibration', 'inspection')),
  status TEXT NOT NULL CHECK (status IN ('valid', 'expired', 'pending')),
  issued_at DATE,
  expires_at DATE,
  certificate_path TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS device_passes_device_id_idx ON device_passes (device_id);

-- Work orders / fault tickets
CREATE TABLE IF NOT EXISTS work_orders (
  id BIGSERIAL PRIMARY KEY,
  device_id BIGINT NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  symptom TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  assignee TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('open', 'in-progress', 'resolved', 'closed')),
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS work_orders_device_id_idx ON work_orders (device_id, status);

-- Spare parts by model
CREATE TABLE IF NOT EXISTS spare_parts (
  id BIGSERIAL PRIMARY KEY,
  model_key TEXT NOT NULL,
  part_number TEXT NOT NULL,
  name TEXT NOT NULL,
  quantity_on_hand INT NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'ea',
  UNIQUE (model_key, part_number)
);

-- Parts used on a work order (CM link)
CREATE TABLE IF NOT EXISTS work_order_parts (
  id BIGSERIAL PRIMARY KEY,
  work_order_id BIGINT NOT NULL REFERENCES work_orders (id) ON DELETE CASCADE,
  spare_part_id BIGINT NOT NULL REFERENCES spare_parts (id),
  qty_used INT NOT NULL DEFAULT 1
);

-- Photo / file attachments (no PHI)
CREATE TABLE IF NOT EXISTS attachments (
  id BIGSERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('work_order', 'maintenance', 'visit')),
  entity_id BIGINT NOT NULL,
  file_path TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  uploaded_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS attachments_entity_idx ON attachments (entity_type, entity_id);

-- Audit trail
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS audit_log_created_at_idx ON audit_log (created_at DESC);
