-- Align Infusion Pump A with Agilia VP demo identity + realistic manuals.
UPDATE devices SET
  name = 'Infusion Pump A',
  model = 'Agilia VP MC',
  manufacturer = 'Fresenius Kabi',
  manufacturer_info = 'Fresenius Kabi Agilia VP MC volumetric infusion pump. CIS demo record for biomedical maintenance (no patient data). Prefer the linked manufacturer technical manual for official limits and diagrams.',
  notes = 'Demo device. QR payload: CIS-QR-INF-1001. Service manual linked to Agilia VP technical documentation.'
WHERE device_id = 'INF-1001';

-- Replace sample local manual metadata for infusion pump.
UPDATE device_manuals m
SET
  title = 'Agilia VP range — CIS service extract (PDF)',
  description = 'Polished demonstration service extract for biomedical PM/CM. For official diagrams and tolerances, open the manufacturer technical manual link below.'
FROM devices d
WHERE m.device_id = d.id
  AND d.device_id = 'INF-1001'
  AND m.file_path = '/manuals/infusion-pump-sample.pdf';

INSERT INTO device_manuals (device_id, title, file_path, description)
SELECT d.id,
       'Agilia VP / VP MC technical manual (external)',
       'https://www.scribd.com/document/703988828/Technical-manual-for-agilia-vp-range-agilia-vp-mc-eng-v1-4',
       'External manufacturer technical manual reference (Agilia VP range, English v1.4). Opens on Scribd — may require a Scribd account. CIS does not host the copyrighted full manual.'
FROM devices d
WHERE d.device_id = 'INF-1001'
  AND NOT EXISTS (
    SELECT 1 FROM device_manuals m
    WHERE m.device_id = d.id
      AND m.file_path LIKE 'https://www.scribd.com/document/703988828%'
  );

UPDATE device_manuals m
SET
  title = 'Patient monitor — CIS service extract (PDF)',
  description = 'Demonstration demonstration service extract with inspection and PM guidance. Not a substitute for the OEM technical manual.'
FROM devices d
WHERE m.device_id = d.id
  AND d.device_id = 'MON-2042'
  AND m.file_path = '/manuals/patient-monitor-sample.pdf';

UPDATE device_manuals m
SET
  title = 'Ventilator — CIS service extract (PDF)',
  description = 'Polished demonstration service extract with leak, alarm, and return-to-service checks. Not a substitute for the OEM technical manual.'
FROM devices d
WHERE m.device_id = d.id
  AND d.device_id = 'VENT-3017'
  AND m.file_path = '/manuals/ventilator-sample.pdf';
