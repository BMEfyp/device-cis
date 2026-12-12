INSERT INTO devices (device_id, name, model, manufacturer, location, status, qr_payload, notes)
VALUES
  (
    'INF-1001',
    'Infusion Pump A',
    'Alaris GH',
    'BD',
    'ICU Bay 3',
    'in-service',
    'CIS-QR-INF-1001',
    'Sample device for demo scan. Printable QR payload: CIS-QR-INF-1001'
  ),
  (
    'MON-2042',
    'Patient Monitor B',
    'IntelliVue MX450',
    'Philips',
    'Ward 2 Station 8',
    'maintenance',
    'CIS-QR-MON-2042',
    'Sample device under preventive maintenance. Printable QR payload: CIS-QR-MON-2042'
  ),
  (
    'VENT-3017',
    'Ventilator C',
    'Servo-u',
    'Getinge',
    'OR 1 Storage',
    'out-of-service',
    'CIS-QR-VENT-3017',
    'Sample out-of-service unit. Printable QR payload: CIS-QR-VENT-3017'
  )
ON CONFLICT (device_id) DO NOTHING;
