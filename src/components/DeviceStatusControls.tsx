"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Role } from "@/lib/roles";
import { canApproveReturnToService } from "@/lib/roles";
import { DEVICE_STATUSES, type DeviceStatus } from "@/lib/device-types";

type Props = {
  deviceId: number;
  status: DeviceStatus;
  role: Role;
};

export function DeviceStatusControls({ deviceId, status, role }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: DeviceStatus) {
    setPending(true);
    setError(null);
    const response = await fetch(`/api/devices/${deviceId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Failed");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <div className="inline-actions">
        {DEVICE_STATUSES.map((s) => {
          const blocked =
            s === "in-service" &&
            s !== status &&
            !canApproveReturnToService(role);
          return (
            <button
              key={s}
              type="button"
              className={`btn ${s === status ? "btn-primary" : "btn-ghost"}`}
              disabled={pending || s === status || blocked}
              title={
                blocked
                  ? "Only senior/admin can approve return-to-service"
                  : undefined
              }
              onClick={() => void change(s)}
            >
              {s}
            </button>
          );
        })}
      </div>
      {error ? <p className="form-error" style={{ marginTop: "0.5rem" }}>{error}</p> : null}
    </div>
  );
}
