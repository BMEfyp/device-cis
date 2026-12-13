DELETE FROM users WHERE username IN ('bmefyp', 'tech', 'senior');

INSERT INTO users (username, password_sha256, role, display_name) VALUES
  ('bmefyp', '5844e70ce0e0d67b67a0704c2bd78280cb5b36a776cd740b3eaea2adf9de98cc', 'admin', 'CIS Admin'),
  ('tech', 'bc62812f19e2944fa15d0b0ec9e5776dbdc99ec297e80fded67c69b41232ad30', 'tech', 'Biomed Tech'),
  ('senior', 'a948270878c7fc3e020ff22e67bfa5d609e5e75221526c83a595a1c1241d5d04', 'senior', 'Senior Engineer');

UPDATE devices SET
  last_pm_at = '2026-09-15 09:30:00+08',
  next_pm_due = '2026-12-14',
  pm_interval_days = 90
WHERE device_id = 'INF-1001';

UPDATE devices SET
  last_pm_at = '2026-10-01 11:00:00+08',
  next_pm_due = '2026-12-10',
  pm_interval_days = 90
WHERE device_id = 'MON-2042';

UPDATE devices SET
  last_pm_at = '2026-06-01 10:00:00+08',
  next_pm_due = '2026-11-30',
  pm_interval_days = 180
WHERE device_id = 'VENT-3017';

INSERT INTO device_passes (device_id, pass_type, status, issued_at, expires_at, certificate_path, notes)
SELECT d.id, 'calibration', 'valid', '2026-06-01', '2027-06-01', '/manuals/infusion-pump-sample.pdf',
       'Demo calibration certificate (sample PDF stand-in).'
FROM devices d WHERE d.device_id = 'INF-1001'
AND NOT EXISTS (SELECT 1 FROM device_passes p WHERE p.device_id = d.id AND p.pass_type = 'calibration');

INSERT INTO device_passes (device_id, pass_type, status, issued_at, expires_at, certificate_path, notes)
SELECT d.id, 'inspection', 'valid', '2026-09-15', '2027-03-15', NULL,
       'Electrical safety inspection demo record.'
FROM devices d WHERE d.device_id = 'INF-1001'
AND NOT EXISTS (SELECT 1 FROM device_passes p WHERE p.device_id = d.id AND p.pass_type = 'inspection');

INSERT INTO device_passes (device_id, pass_type, status, issued_at, expires_at, notes)
SELECT d.id, 'calibration', 'expired', '2025-01-10', '2026-01-10',
       'Demo expired calibration — renew before return to service.'
FROM devices d WHERE d.device_id = 'VENT-3017'
AND NOT EXISTS (SELECT 1 FROM device_passes p WHERE p.device_id = d.id AND p.pass_type = 'calibration');

INSERT INTO device_passes (device_id, pass_type, status, issued_at, expires_at, notes)
SELECT d.id, 'inspection', 'pending', NULL, '2026-12-20',
       'Inspection scheduled.'
FROM devices d WHERE d.device_id = 'MON-2042'
AND NOT EXISTS (SELECT 1 FROM device_passes p WHERE p.device_id = d.id AND p.pass_type = 'inspection');

INSERT INTO spare_parts (model_key, part_number, name, quantity_on_hand) VALUES
  ('Agilia VP MC', 'AG-DOOR-01', 'Door latch assembly', 4),
  ('Agilia VP MC', 'AG-BATT-02', 'Battery pack', 2),
  ('Agilia VP MC', 'AG-SET-GDE', 'Set guide / platen kit', 6),
  ('IntelliVue MX450', 'MX-ECG-CBL', 'ECG trunk cable', 5),
  ('IntelliVue MX450', 'MX-SPO2-CBL', 'SpO2 cable', 3),
  ('IntelliVue MX450', 'MX-NIBP-HS', 'NIBP hose', 4),
  ('Servo-u', 'SV-FLW-SNS', 'Flow sensor', 2),
  ('Servo-u', 'SV-FILTER', 'Inspiratory filter', 10)
ON CONFLICT (model_key, part_number) DO NOTHING;

INSERT INTO work_orders (device_id, symptom, priority, assignee, status, created_by, created_at)
SELECT d.id, 'Intermittent occlusion alarm during mid-rate infusion.', 'high', 'tech', 'open', 'bmefyp',
       '2026-12-11 08:00:00+08'
FROM devices d WHERE d.device_id = 'INF-1001'
AND NOT EXISTS (
  SELECT 1 FROM work_orders w WHERE w.device_id = d.id AND w.symptom LIKE 'Intermittent occlusion%'
);

INSERT INTO work_orders (device_id, symptom, priority, assignee, status, created_by, created_at)
SELECT d.id, 'SpO2 readings drop to zero when cable flexed.', 'medium', 'tech', 'in-progress', 'senior',
       '2026-12-09 13:20:00+08'
FROM devices d WHERE d.device_id = 'MON-2042'
AND NOT EXISTS (
  SELECT 1 FROM work_orders w WHERE w.device_id = d.id AND w.symptom LIKE 'SpO2 readings%'
);

INSERT INTO audit_log (actor, action, entity_type, entity_id, detail)
SELECT 'bmefyp', 'seed', 'system', '0', 'Ops extensions seeded (PM schedule, passes, tickets, parts).'
WHERE NOT EXISTS (SELECT 1 FROM audit_log WHERE action = 'seed' AND entity_type = 'system');
