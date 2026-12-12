UPDATE devices SET
  serial_number = 'SN-INF-1001-A7',
  supplier = 'Hospital Biomed Supply Co.',
  manufacturer_info = 'BD Alaris GH — volumetric infusion pump. Class IIb medical device (demo).'
WHERE device_id = 'INF-1001';

UPDATE devices SET
  serial_number = 'SN-MON-2042-B3',
  supplier = 'Philips Healthcare HK',
  manufacturer_info = 'Philips IntelliVue MX450 — bedside patient monitor (equipment record only; no PHI).'
WHERE device_id = 'MON-2042';

UPDATE devices SET
  serial_number = 'SN-VENT-3017-C1',
  supplier = 'Getinge Group Distributor',
  manufacturer_info = 'Getinge Servo-u — intensive care ventilator. Demo unit for CIS training.'
WHERE device_id = 'VENT-3017';

INSERT INTO device_manuals (device_id, title, file_path, description)
SELECT d.id, 'Sample service manual (PDF)', '/manuals/infusion-pump-sample.pdf',
       'Short example PDF for demo — not a real manufacturer manual.'
FROM devices d WHERE d.device_id = 'INF-1001'
  AND NOT EXISTS (
    SELECT 1 FROM device_manuals m WHERE m.device_id = d.id AND m.file_path = '/manuals/infusion-pump-sample.pdf'
  );

INSERT INTO device_manuals (device_id, title, file_path, description)
SELECT d.id, 'Sample service manual (PDF)', '/manuals/patient-monitor-sample.pdf',
       'Short example PDF for demo — not a real manufacturer manual.'
FROM devices d WHERE d.device_id = 'MON-2042'
  AND NOT EXISTS (
    SELECT 1 FROM device_manuals m WHERE m.device_id = d.id AND m.file_path = '/manuals/patient-monitor-sample.pdf'
  );

INSERT INTO device_manuals (device_id, title, file_path, description)
SELECT d.id, 'Sample service manual (PDF)', '/manuals/ventilator-sample.pdf',
       'Short example PDF for demo — not a real manufacturer manual.'
FROM devices d WHERE d.device_id = 'VENT-3017'
  AND NOT EXISTS (
    SELECT 1 FROM device_manuals m WHERE m.device_id = d.id AND m.file_path = '/manuals/ventilator-sample.pdf'
  );

INSERT INTO maintenance_records (device_id, work_type, work_done, performed_by, performed_at, notes)
SELECT d.id, 'PM', 'Annual preventive maintenance — power, occlusion, flow accuracy checks.',
       'Tech. Chan', '2026-09-15 09:30:00+08', 'All checklist items passed.'
FROM devices d WHERE d.device_id = 'INF-1001'
  AND NOT EXISTS (
    SELECT 1 FROM maintenance_records r
    WHERE r.device_id = d.id AND r.work_type = 'PM' AND r.performed_at = '2026-09-15 09:30:00+08'
  );

INSERT INTO maintenance_records (device_id, work_type, work_done, performed_by, performed_at, notes)
SELECT d.id, 'CM', 'Replaced worn door latch; verified infusion resume after open/close.',
       'Tech. Wong', '2026-11-02 14:10:00+08', 'Corrective maintenance after user report.'
FROM devices d WHERE d.device_id = 'INF-1001'
  AND NOT EXISTS (
    SELECT 1 FROM maintenance_records r
    WHERE r.device_id = d.id AND r.work_type = 'CM' AND r.performed_at = '2026-11-02 14:10:00+08'
  );

INSERT INTO maintenance_records (device_id, work_type, work_done, performed_by, performed_at, notes)
SELECT d.id, 'PM', 'Display calibration check and SpO2 cable continuity (equipment only).',
       'Tech. Lam', '2026-10-01 11:00:00+08', 'Monitor under scheduled PM.'
FROM devices d WHERE d.device_id = 'MON-2042'
  AND NOT EXISTS (
    SELECT 1 FROM maintenance_records r
    WHERE r.device_id = d.id AND r.work_type = 'PM' AND r.performed_at = '2026-10-01 11:00:00+08'
  );

INSERT INTO maintenance_records (device_id, work_type, work_done, performed_by, performed_at, notes)
SELECT d.id, 'CM', 'Circuit leak alarm false positive — cleaned valve seat; retested.',
       'Tech. Ho', '2026-08-20 16:45:00+08', 'Returned to storage after CM; still out-of-service pending final sign-off.'
FROM devices d WHERE d.device_id = 'VENT-3017'
  AND NOT EXISTS (
    SELECT 1 FROM maintenance_records r
    WHERE r.device_id = d.id AND r.work_type = 'CM' AND r.performed_at = '2026-08-20 16:45:00+08'
  );

INSERT INTO pm_inspections (device_id, title, inspector, inspected_at, notes)
SELECT d.id, 'Quarterly PM checklist', 'Tech. Chan', '2026-09-15 09:30:00+08',
       'Demo inspection linked to annual PM visit.'
FROM devices d WHERE d.device_id = 'INF-1001'
  AND NOT EXISTS (
    SELECT 1 FROM pm_inspections p
    WHERE p.device_id = d.id AND p.inspected_at = '2026-09-15 09:30:00+08'
  );

INSERT INTO pm_inspection_items (inspection_id, item_label, sort_order, result, item_notes)
SELECT p.id, v.item_label, v.sort_order, v.result, v.item_notes
FROM pm_inspections p
JOIN devices d ON d.id = p.device_id
CROSS JOIN (
  VALUES
    (1, 'Housing / labels intact', 'pass', ''),
    (2, 'Power-on self-test', 'pass', ''),
    (3, 'Occlusion alarm test', 'pass', ''),
    (4, 'Flow accuracy spot check', 'pass', 'Within demo tolerance'),
    (5, 'Battery backup demo', 'na', 'AC-only station this visit')
) AS v(sort_order, item_label, result, item_notes)
WHERE d.device_id = 'INF-1001'
  AND p.inspected_at = '2026-09-15 09:30:00+08'
  AND NOT EXISTS (
    SELECT 1 FROM pm_inspection_items i WHERE i.inspection_id = p.id
  );
