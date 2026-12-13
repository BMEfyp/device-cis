export type PmChecklistTemplate = {
  title: string;
  items: string[];
};

const COMMON_START = [
  "Housing / labels / asset tag intact",
  "Power cord / connectors intact",
  "Power-on self-test",
] as const;

const INFUSION_PUMP: PmChecklistTemplate = {
  title: "Infusion pump PM checklist",
  items: [
    ...COMMON_START,
    "Door latch / mechanism check",
    "Occlusion alarm test",
    "Air-in-line alarm test",
    "Flow rate accuracy test",
    "Bolus / secondary delivery check",
    "Keep-vein-open (KVO) function",
    "Battery backup / low-battery alarm",
    "Display / keypad function",
    "Cleaning completed",
  ],
};

const PATIENT_MONITOR: PmChecklistTemplate = {
  title: "Patient monitor PM checklist",
  items: [
    ...COMMON_START,
    "Display brightness / touch / controls",
    "ECG lead integrity check (equipment only)",
    "SpO2 probe / cable continuity",
    "NIBP cuff / hose leak check",
    "Alarm audio / visual verification",
    "Trend / recorder output (if fitted)",
    "Battery backup / charger",
    "Network / sync interface (if used)",
    "Cleaning completed",
  ],
};

const VENTILATOR: PmChecklistTemplate = {
  title: "Ventilator PM checklist",
  items: [
    ...COMMON_START,
    "Breathing circuit leak test",
    "Flow sensor calibration check",
    "Pressure sensor / PEEP check",
    "Oxygen blender / FiO2 accuracy",
    "Apnea / disconnect alarm test",
    "High / low pressure alarm test",
    "Humidifier interface (if fitted)",
    "Battery backup / UPS path",
    "Cleaning / filter inspection",
  ],
};

const GENERIC: PmChecklistTemplate = {
  title: "General biomedical PM checklist",
  items: [
    ...COMMON_START,
    "Safety / ground continuity (as applicable)",
    "Functional performance check",
    "Alarm verification",
    "Accessories / consumable interfaces",
    "Battery / power backup",
    "Cleaning completed",
  ],
};

/** Pick a device-specific PM checklist from device ID / name / model. */
export function getPmChecklistForDevice(input: {
  device_id: string;
  name?: string | null;
  model?: string | null;
}): PmChecklistTemplate {
  const blob = `${input.device_id} ${input.name ?? ""} ${input.model ?? ""}`.toLowerCase();

  if (
    input.device_id.startsWith("INF-") ||
    /infusion|alaris|pump/.test(blob)
  ) {
    return INFUSION_PUMP;
  }
  if (
    input.device_id.startsWith("MON-") ||
    /monitor|intellivue|mx450/.test(blob)
  ) {
    return PATIENT_MONITOR;
  }
  if (
    input.device_id.startsWith("VENT-") ||
    /ventilat|servo/.test(blob)
  ) {
    return VENTILATOR;
  }
  return GENERIC;
}
