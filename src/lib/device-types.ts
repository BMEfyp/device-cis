export const DEVICE_STATUSES = [
  "in-service",
  "out-of-service",
  "maintenance",
] as const;

export type DeviceStatus = (typeof DEVICE_STATUSES)[number];

export const PM_RESULTS = ["pass", "fail", "na"] as const;
export type PmResult = (typeof PM_RESULTS)[number];

export const WORK_TYPES = ["PM", "CM"] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export type Device = {
  id: number;
  device_id: string;
  name: string;
  model: string;
  manufacturer: string | null;
  manufacturer_info: string | null;
  serial_number: string | null;
  supplier: string | null;
  location: string;
  status: DeviceStatus;
  qr_payload: string;
  notes: string;
  last_pm_at?: string | Date | null;
  next_pm_due?: string | null;
  pm_interval_days?: number;
  created_at: string | Date;
  updated_at: string | Date;
};

export type DeviceInput = {
  device_id: string;
  name: string;
  model: string;
  manufacturer?: string | null;
  manufacturer_info?: string | null;
  serial_number?: string | null;
  supplier?: string | null;
  location: string;
  status: DeviceStatus;
  qr_payload: string;
  notes?: string;
};

export type DeviceManual = {
  id: number;
  device_id: number;
  title: string;
  file_path: string;
  description: string;
  created_at: string | Date;
};

export type MaintenanceRecord = {
  id: number;
  device_id: number;
  work_type: WorkType;
  work_done: string;
  performed_by: string;
  performed_at: string | Date;
  notes: string;
  created_at: string | Date;
};

export type PmInspectionItem = {
  id: number;
  inspection_id: number;
  item_label: string;
  sort_order: number;
  result: PmResult;
  item_notes: string;
};

export type PmInspection = {
  id: number;
  device_id: number;
  title: string;
  inspector: string;
  inspected_at: string | Date;
  notes: string;
  created_at: string | Date;
  items?: PmInspectionItem[];
};

export function statusLabel(status: DeviceStatus): string {
  switch (status) {
    case "in-service":
      return "In service";
    case "out-of-service":
      return "Out of service";
    case "maintenance":
      return "Maintenance";
  }
}

export function pmResultLabel(result: PmResult): string {
  switch (result) {
    case "pass":
      return "Pass";
    case "fail":
      return "Fail";
    case "na":
      return "N/A";
  }
}

export function formatTimestamp(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-HK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Hong_Kong",
  }).format(date);
}

export function formatDateOnly(
  value: string | Date | null | undefined,
): string {
  if (value == null || value === "") return "—";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "—";
    return value.toISOString().slice(0, 10);
  }
  const s = String(value);
  return s.includes("T") ? s.slice(0, 10) : s;
}

/** @deprecated Use getPmChecklistForDevice() — kept for older imports. */
export const DEFAULT_PM_CHECKLIST = [
  "Housing / labels / asset tag intact",
  "Power cord / connectors intact",
  "Power-on self-test",
  "Safety / ground continuity (as applicable)",
  "Functional performance check",
  "Alarm verification",
  "Accessories / consumable interfaces",
  "Battery / power backup",
  "Cleaning completed",
] as const;
