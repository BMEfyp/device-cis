ALTER TABLE devices ADD COLUMN IF NOT EXISTS serial_number TEXT;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS supplier TEXT;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS manufacturer_info TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS devices_serial_number_uidx
  ON devices (serial_number)
  WHERE serial_number IS NOT NULL AND serial_number <> '';
