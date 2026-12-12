import { sql } from "./db";
import {
  PM_RESULTS,
  WORK_TYPES,
  type DeviceManual,
  type MaintenanceRecord,
  type PmInspection,
  type PmInspectionItem,
  type PmResult,
  type WorkType,
} from "./device-types";

export async function listManualsForDevice(
  deviceId: number,
): Promise<DeviceManual[]> {
  return sql<DeviceManual>(
    `SELECT id, device_id, title, file_path, description, created_at
     FROM device_manuals WHERE device_id = $1 ORDER BY id ASC`,
    [deviceId],
  );
}

export async function listMaintenanceForDevice(
  deviceId: number,
): Promise<MaintenanceRecord[]> {
  return sql<MaintenanceRecord>(
    `SELECT id, device_id, work_type, work_done, performed_by, performed_at, notes, created_at
     FROM maintenance_records
     WHERE device_id = $1
     ORDER BY performed_at DESC, id DESC`,
    [deviceId],
  );
}

export async function createMaintenanceRecord(input: {
  device_id: number;
  work_type: WorkType;
  work_done: string;
  performed_by?: string;
  notes?: string;
}): Promise<MaintenanceRecord> {
  if (!WORK_TYPES.includes(input.work_type)) {
    throw new Error("work_type must be PM or CM");
  }
  const work_done = input.work_done.trim();
  if (!work_done) throw new Error("work_done is required");
  const rows = await sql<MaintenanceRecord>(
    `INSERT INTO maintenance_records (
       device_id, work_type, work_done, performed_by, notes
     ) VALUES ($1, $2, $3, $4, $5)
     RETURNING id, device_id, work_type, work_done, performed_by, performed_at, notes, created_at`,
    [
      input.device_id,
      input.work_type,
      work_done,
      (input.performed_by ?? "").trim(),
      (input.notes ?? "").trim(),
    ],
  );
  return rows[0];
}

export async function listPmInspectionsForDevice(
  deviceId: number,
): Promise<PmInspection[]> {
  const inspections = await sql<PmInspection>(
    `SELECT id, device_id, title, inspector, inspected_at, notes, created_at
     FROM pm_inspections
     WHERE device_id = $1
     ORDER BY inspected_at DESC, id DESC`,
    [deviceId],
  );
  if (inspections.length === 0) return [];
  const ids = inspections.map((i) => i.id);
  const placeholders = ids.map((_, index) => `$${index + 1}`).join(", ");
  const items = await sql<PmInspectionItem>(
    `SELECT id, inspection_id, item_label, sort_order, result, item_notes
     FROM pm_inspection_items
     WHERE inspection_id IN (${placeholders})
     ORDER BY sort_order ASC, id ASC`,
    ids,
  );
  const byInspection = new Map<number, PmInspectionItem[]>();
  for (const item of items) {
    const list = byInspection.get(item.inspection_id) ?? [];
    list.push(item);
    byInspection.set(item.inspection_id, list);
  }
  return inspections.map((insp) => ({
    ...insp,
    items: byInspection.get(insp.id) ?? [],
  }));
}

export async function createPmInspection(input: {
  device_id: number;
  title?: string;
  inspector?: string;
  notes?: string;
  items: { item_label: string; result: PmResult; item_notes?: string }[];
}): Promise<PmInspection> {
  if (!input.items.length) throw new Error("At least one checklist item required");
  for (const item of input.items) {
    if (!PM_RESULTS.includes(item.result)) {
      throw new Error("Each item result must be pass, fail, or na");
    }
    if (!item.item_label.trim()) throw new Error("item_label required");
  }

  const rows = await sql<PmInspection>(
    `INSERT INTO pm_inspections (device_id, title, inspector, notes)
     VALUES ($1, $2, $3, $4)
     RETURNING id, device_id, title, inspector, inspected_at, notes, created_at`,
    [
      input.device_id,
      (input.title ?? "Preventive maintenance checklist").trim(),
      (input.inspector ?? "").trim(),
      (input.notes ?? "").trim(),
    ],
  );
  const inspection = rows[0];
  const createdItems: PmInspectionItem[] = [];
  for (let i = 0; i < input.items.length; i++) {
    const item = input.items[i];
    const itemRows = await sql<PmInspectionItem>(
      `INSERT INTO pm_inspection_items (
         inspection_id, item_label, sort_order, result, item_notes
       ) VALUES ($1, $2, $3, $4, $5)
       RETURNING id, inspection_id, item_label, sort_order, result, item_notes`,
      [
        inspection.id,
        item.item_label.trim(),
        i + 1,
        item.result,
        (item.item_notes ?? "").trim(),
      ],
    );
    createdItems.push(itemRows[0]);
  }
  return { ...inspection, items: createdItems };
}
