import { sql } from "./db";
import { writeAudit } from "./audit";
import type { Role } from "./roles";

export type PmScheduleRow = {
  id: number;
  device_id: string;
  name: string;
  model: string;
  location: string;
  status: string;
  last_pm_at: string | Date | null;
  next_pm_due: string | null;
  pm_interval_days: number;
};

export type DevicePass = {
  id: number;
  device_id: number;
  pass_type: "calibration" | "inspection";
  status: "valid" | "expired" | "pending";
  issued_at: string | null;
  expires_at: string | null;
  certificate_path: string | null;
  notes: string;
  created_at: string | Date;
};

export type WorkOrder = {
  id: number;
  device_id: number;
  symptom: string;
  priority: "low" | "medium" | "high" | "critical";
  assignee: string;
  status: "open" | "in-progress" | "resolved" | "closed";
  created_by: string;
  created_at: string | Date;
  updated_at: string | Date;
  device_code?: string;
  device_name?: string;
};

export type SparePart = {
  id: number;
  model_key: string;
  part_number: string;
  name: string;
  quantity_on_hand: number;
  unit: string;
};

export type Attachment = {
  id: number;
  entity_type: "work_order" | "maintenance" | "visit";
  entity_id: number;
  file_path: string;
  caption: string;
  uploaded_by: string;
  created_at: string | Date;
};

function startOfWeek(d = new Date()): Date {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() + diff);
  return x;
}

function endOfWeek(d = new Date()): Date {
  const s = startOfWeek(d);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  e.setHours(23, 59, 59, 999);
  return e;
}

export function classifyPmDue(
  nextDue: string | Date | null | undefined,
  now = new Date(),
) {
  if (nextDue == null || nextDue === "") return "none" as const;
  const raw =
    nextDue instanceof Date
      ? nextDue.toISOString().slice(0, 10)
      : String(nextDue);
  const due = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (Number.isNaN(due.getTime())) return "none" as const;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (due < today) return "overdue" as const;
  const weekEnd = endOfWeek(now);
  if (due <= weekEnd) return "due_this_week" as const;
  return "upcoming" as const;
}

export async function listPmSchedule(): Promise<PmScheduleRow[]> {
  return sql<PmScheduleRow>(
    `SELECT id, device_id, name, model, location, status,
            last_pm_at, next_pm_due, pm_interval_days
     FROM devices
     ORDER BY next_pm_due ASC NULLS LAST, device_id ASC`,
  );
}

export async function bumpPmScheduleAfterInspection(
  deviceId: number,
  actor: string,
): Promise<void> {
  const rows = await sql<{ pm_interval_days: number }>(
    `SELECT pm_interval_days FROM devices WHERE id = $1`,
    [deviceId],
  );
  const interval = rows[0]?.pm_interval_days ?? 90;
  const next = new Date();
  next.setDate(next.getDate() + interval);
  const nextStr = next.toISOString().slice(0, 10);
  await sql(
    `UPDATE devices SET last_pm_at = NOW(), next_pm_due = $2, updated_at = NOW() WHERE id = $1`,
    [deviceId, nextStr],
  );
  await writeAudit({
    actor,
    action: "pm_schedule_bumped",
    entity_type: "device",
    entity_id: deviceId,
    detail: `Next PM due set to ${nextStr} (+${interval} days)`,
  });
}

export async function listPassesForDevice(deviceId: number): Promise<DevicePass[]> {
  return sql<DevicePass>(
    `SELECT id, device_id, pass_type, status, issued_at, expires_at,
            certificate_path, notes, created_at
     FROM device_passes WHERE device_id = $1
     ORDER BY expires_at NULLS LAST, id DESC`,
    [deviceId],
  );
}

export async function listAllPasses(): Promise<(DevicePass & { device_code: string; device_name: string })[]> {
  return sql(
    `SELECT p.*, d.device_id AS device_code, d.name AS device_name
     FROM device_passes p
     JOIN devices d ON d.id = p.device_id
     ORDER BY p.expires_at NULLS LAST, p.id DESC`,
  );
}

export async function createPass(input: {
  device_id: number;
  pass_type: "calibration" | "inspection";
  status: "valid" | "expired" | "pending";
  issued_at?: string | null;
  expires_at?: string | null;
  certificate_path?: string | null;
  notes?: string;
  actor: string;
}): Promise<DevicePass> {
  const rows = await sql<DevicePass>(
    `INSERT INTO device_passes (
       device_id, pass_type, status, issued_at, expires_at, certificate_path, notes
     ) VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING id, device_id, pass_type, status, issued_at, expires_at, certificate_path, notes, created_at`,
    [
      input.device_id,
      input.pass_type,
      input.status,
      input.issued_at || null,
      input.expires_at || null,
      input.certificate_path || null,
      input.notes ?? "",
    ],
  );
  await writeAudit({
    actor: input.actor,
    action: "pass_created",
    entity_type: "device_pass",
    entity_id: rows[0].id,
    detail: `${input.pass_type} ${input.status}`,
  });
  return rows[0];
}

export async function listWorkOrders(deviceId?: number): Promise<WorkOrder[]> {
  if (deviceId) {
    return sql<WorkOrder>(
      `SELECT w.*, d.device_id AS device_code, d.name AS device_name
       FROM work_orders w JOIN devices d ON d.id = w.device_id
       WHERE w.device_id = $1
       ORDER BY w.updated_at DESC`,
      [deviceId],
    );
  }
  return sql<WorkOrder>(
    `SELECT w.*, d.device_id AS device_code, d.name AS device_name
     FROM work_orders w JOIN devices d ON d.id = w.device_id
     ORDER BY
       CASE w.status WHEN 'open' THEN 0 WHEN 'in-progress' THEN 1 WHEN 'resolved' THEN 2 ELSE 3 END,
       CASE w.priority WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
       w.updated_at DESC`,
  );
}

export async function createWorkOrder(input: {
  device_id: number;
  symptom: string;
  priority: WorkOrder["priority"];
  assignee?: string;
  created_by: string;
}): Promise<WorkOrder> {
  const rows = await sql<WorkOrder>(
    `INSERT INTO work_orders (device_id, symptom, priority, assignee, status, created_by)
     VALUES ($1,$2,$3,$4,'open',$5)
     RETURNING *`,
    [
      input.device_id,
      input.symptom.trim(),
      input.priority,
      (input.assignee ?? "").trim(),
      input.created_by,
    ],
  );
  await writeAudit({
    actor: input.created_by,
    action: "work_order_opened",
    entity_type: "work_order",
    entity_id: rows[0].id,
    detail: input.symptom.trim().slice(0, 120),
  });
  return rows[0];
}

export async function updateWorkOrderStatus(input: {
  id: number;
  status: WorkOrder["status"];
  actor: string;
  role: Role;
}): Promise<WorkOrder | null> {
  if (input.status === "closed") {
    const { canCloseWorkOrder } = await import("./roles");
    if (!canCloseWorkOrder(input.role)) {
      throw new Error("Only senior or admin can close work orders");
    }
  }
  const rows = await sql<WorkOrder>(
    `UPDATE work_orders SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [input.id, input.status],
  );
  if (rows[0]) {
    await writeAudit({
      actor: input.actor,
      action: "work_order_status",
      entity_type: "work_order",
      entity_id: input.id,
      detail: `Status → ${input.status}`,
    });
  }
  return rows[0] ?? null;
}

export async function listSpareParts(modelKey?: string): Promise<SparePart[]> {
  if (modelKey) {
    return sql<SparePart>(
      `SELECT * FROM spare_parts WHERE model_key = $1 ORDER BY part_number`,
      [modelKey],
    );
  }
  return sql<SparePart>(`SELECT * FROM spare_parts ORDER BY model_key, part_number`);
}

export async function linkPartToWorkOrder(input: {
  work_order_id: number;
  spare_part_id: number;
  qty_used: number;
  actor: string;
}): Promise<void> {
  await sql(
    `INSERT INTO work_order_parts (work_order_id, spare_part_id, qty_used) VALUES ($1,$2,$3)`,
    [input.work_order_id, input.spare_part_id, input.qty_used],
  );
  await sql(
    `UPDATE spare_parts SET quantity_on_hand = GREATEST(quantity_on_hand - $2, 0) WHERE id = $1`,
    [input.spare_part_id, input.qty_used],
  );
  await writeAudit({
    actor: input.actor,
    action: "part_used_on_cm",
    entity_type: "work_order",
    entity_id: input.work_order_id,
    detail: `Part ${input.spare_part_id} qty ${input.qty_used}`,
  });
}

export async function listAttachments(
  entityType: Attachment["entity_type"],
  entityId: number,
): Promise<Attachment[]> {
  return sql<Attachment>(
    `SELECT * FROM attachments WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC`,
    [entityType, entityId],
  );
}

export async function addAttachment(input: {
  entity_type: Attachment["entity_type"];
  entity_id: number;
  file_path: string;
  caption?: string;
  uploaded_by: string;
}): Promise<Attachment> {
  const rows = await sql<Attachment>(
    `INSERT INTO attachments (entity_type, entity_id, file_path, caption, uploaded_by)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [
      input.entity_type,
      input.entity_id,
      input.file_path,
      input.caption ?? "",
      input.uploaded_by,
    ],
  );
  await writeAudit({
    actor: input.uploaded_by,
    action: "attachment_added",
    entity_type: input.entity_type,
    entity_id: input.entity_id,
    detail: input.file_path,
  });
  return rows[0];
}

export async function updateDeviceStatusWithAudit(input: {
  deviceId: number;
  status: string;
  actor: string;
  role: Role;
}): Promise<void> {
  if (input.status === "in-service") {
    const { canApproveReturnToService } = await import("./roles");
    if (!canApproveReturnToService(input.role)) {
      throw new Error("Only senior or admin can approve return-to-service");
    }
  }
  await sql(`UPDATE devices SET status = $2, updated_at = NOW() WHERE id = $1`, [
    input.deviceId,
    input.status,
  ]);
  await writeAudit({
    actor: input.actor,
    action: "device_status_changed",
    entity_type: "device",
    entity_id: input.deviceId,
    detail: `Status → ${input.status}`,
  });
}
