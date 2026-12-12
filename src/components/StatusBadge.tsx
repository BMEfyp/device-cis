import { statusLabel, type DeviceStatus } from "@/lib/device-types";

export function StatusBadge({ status }: { status: DeviceStatus }) {
  return (
    <span className={`status-badge status-${status}`}>{statusLabel(status)}</span>
  );
}
