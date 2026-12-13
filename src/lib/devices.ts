import { sql } from "./db";
import {
  DEVICE_STATUSES,
  type Device,
  type DeviceInput,
} from "./device-types";

export type { Device, DeviceInput, DeviceStatus } from "./device-types";
export {
  DEVICE_STATUSES,
  formatTimestamp,
  statusLabel,
} from "./device-types";

const DEVICE_COLUMNS = `id, device_id, name, model, manufacturer, manufacturer_info,
  serial_number, supplier, location, status, qr_payload, notes,
  last_pm_at, next_pm_due, pm_interval_days, created_at, updated_at`;

function normalize(input: DeviceInput): DeviceInput {
  const device_id = input.device_id.trim();
  const name = input.name.trim();
  const model = input.model.trim();
  const location = input.location.trim();
  const qr_payload = input.qr_payload.trim();
  const manufacturer = input.manufacturer?.trim() || null;
  const manufacturer_info = input.manufacturer_info?.trim() || null;
  const serial_number = input.serial_number?.trim() || null;
  const supplier = input.supplier?.trim() || null;
  const notes = (input.notes ?? "").trim();

  if (!device_id || !name || !model || !location || !qr_payload) {
    throw new Error(
      "device_id, name, model, location, and qr_payload are required",
    );
  }
  if (!DEVICE_STATUSES.includes(input.status)) {
    throw new Error("Invalid status");
  }

  return {
    device_id,
    name,
    model,
    manufacturer,
    manufacturer_info,
    serial_number,
    supplier,
    location,
    status: input.status,
    qr_payload,
    notes,
  };
}

export async function listDevices(): Promise<Device[]> {
  return sql<Device>(
    `SELECT ${DEVICE_COLUMNS} FROM devices ORDER BY device_id ASC`,
  );
}

export async function getDeviceById(id: number): Promise<Device | null> {
  const rows = await sql<Device>(
    `SELECT ${DEVICE_COLUMNS} FROM devices WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function getDeviceByDeviceId(
  deviceId: string,
): Promise<Device | null> {
  const rows = await sql<Device>(
    `SELECT ${DEVICE_COLUMNS} FROM devices WHERE device_id = $1`,
    [deviceId],
  );
  return rows[0] ?? null;
}

export async function getDeviceByQrPayload(
  code: string,
): Promise<Device | null> {
  const rows = await sql<Device>(
    `SELECT ${DEVICE_COLUMNS} FROM devices WHERE qr_payload = $1`,
    [code.trim()],
  );
  return rows[0] ?? null;
}

export async function getDeviceBySerial(
  serial: string,
): Promise<Device | null> {
  const rows = await sql<Device>(
    `SELECT ${DEVICE_COLUMNS} FROM devices WHERE serial_number = $1`,
    [serial.trim()],
  );
  return rows[0] ?? null;
}

/** Resolve scan: QR payload, device ID, then serial number. */
export async function lookupDeviceByScanCode(
  code: string,
): Promise<Device | null> {
  const value = code.trim();
  if (!value) return null;
  return (
    (await getDeviceByQrPayload(value)) ??
    (await getDeviceByDeviceId(value)) ??
    (await getDeviceBySerial(value))
  );
}

export async function createDevice(input: DeviceInput): Promise<Device> {
  const data = normalize(input);
  const rows = await sql<Device>(
    `INSERT INTO devices (
       device_id, name, model, manufacturer, manufacturer_info,
       serial_number, supplier, location, status, qr_payload, notes
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING ${DEVICE_COLUMNS}`,
    [
      data.device_id,
      data.name,
      data.model,
      data.manufacturer,
      data.manufacturer_info,
      data.serial_number,
      data.supplier,
      data.location,
      data.status,
      data.qr_payload,
      data.notes ?? "",
    ],
  );
  return rows[0];
}

export async function updateDevice(
  id: number,
  input: DeviceInput,
): Promise<Device | null> {
  const data = normalize(input);
  const rows = await sql<Device>(
    `UPDATE devices SET
       device_id = $2,
       name = $3,
       model = $4,
       manufacturer = $5,
       manufacturer_info = $6,
       serial_number = $7,
       supplier = $8,
       location = $9,
       status = $10,
       qr_payload = $11,
       notes = $12,
       updated_at = NOW()
     WHERE id = $1
     RETURNING ${DEVICE_COLUMNS}`,
    [
      id,
      data.device_id,
      data.name,
      data.model,
      data.manufacturer,
      data.manufacturer_info,
      data.serial_number,
      data.supplier,
      data.location,
      data.status,
      data.qr_payload,
      data.notes ?? "",
    ],
  );
  return rows[0] ?? null;
}
