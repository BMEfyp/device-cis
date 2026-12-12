CREATE TABLE IF NOT EXISTS device_manuals (
  id BIGSERIAL PRIMARY KEY,
  device_id BIGINT NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_path TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS device_manuals_device_id_idx ON device_manuals (device_id);

CREATE TABLE IF NOT EXISTS maintenance_records (
  id BIGSERIAL PRIMARY KEY,
  device_id BIGINT NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  work_type TEXT NOT NULL CHECK (work_type IN ('PM', 'CM')),
  work_done TEXT NOT NULL,
  performed_by TEXT NOT NULL DEFAULT '',
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS maintenance_records_device_id_idx
  ON maintenance_records (device_id, performed_at DESC);

CREATE TABLE IF NOT EXISTS pm_inspections (
  id BIGSERIAL PRIMARY KEY,
  device_id BIGINT NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Preventive maintenance checklist',
  inspector TEXT NOT NULL DEFAULT '',
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS pm_inspections_device_id_idx
  ON pm_inspections (device_id, inspected_at DESC);

CREATE TABLE IF NOT EXISTS pm_inspection_items (
  id BIGSERIAL PRIMARY KEY,
  inspection_id BIGINT NOT NULL REFERENCES pm_inspections (id) ON DELETE CASCADE,
  item_label TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  result TEXT NOT NULL CHECK (result IN ('pass', 'fail', 'na')),
  item_notes TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS pm_inspection_items_inspection_id_idx
  ON pm_inspection_items (inspection_id, sort_order);
