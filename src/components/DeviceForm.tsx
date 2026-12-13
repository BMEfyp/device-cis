"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  DEVICE_STATUSES,
  type Device,
  type DeviceStatus,
} from "@/lib/device-types";

type Props = {
  mode: "create" | "edit";
  initial?: Device;
};

export function DeviceForm({ mode, initial }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<DeviceStatus>(
    initial?.status ?? "in-service",
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      device_id: String(form.get("device_id") ?? ""),
      name: String(form.get("name") ?? ""),
      model: String(form.get("model") ?? ""),
      manufacturer: String(form.get("manufacturer") ?? ""),
      manufacturer_info: String(form.get("manufacturer_info") ?? ""),
      serial_number: String(form.get("serial_number") ?? ""),
      supplier: String(form.get("supplier") ?? ""),
      location: String(form.get("location") ?? ""),
      status,
      qr_payload: String(form.get("qr_payload") ?? ""),
      notes: String(form.get("notes") ?? ""),
    };

    try {
      const response = await fetch(
        mode === "create" ? "/api/devices" : `/api/devices/${initial?.id}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json()) as {
        device?: Device;
        error?: string;
      };
      if (!response.ok || !data.device) {
        setError(data.error ?? "Save failed");
        setPending(false);
        return;
      }
      router.push(`/devices/${data.device.id}`);
      router.refresh();
    } catch {
      setError("Network error while saving");
      setPending(false);
    }
  }

  return (
    <form className="device-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Device ID
          <input
            name="device_id"
            required
            defaultValue={initial?.device_id ?? ""}
            placeholder="INF-1001"
            autoComplete="off"
          />
        </label>
        <label>
          Serial number
          <input
            name="serial_number"
            defaultValue={initial?.serial_number ?? ""}
            placeholder="SN-INF-1001-A7"
            autoComplete="off"
          />
        </label>
        <label>
          QR / barcode payload
          <input
            name="qr_payload"
            required
            defaultValue={initial?.qr_payload ?? ""}
            placeholder="CIS-QR-INF-1001"
            autoComplete="off"
          />
        </label>
        <label>
          Name
          <input
            name="name"
            required
            defaultValue={initial?.name ?? ""}
            placeholder="Infusion Pump A"
          />
        </label>
        <label>
          Model
          <input
            name="model"
            required
            defaultValue={initial?.model ?? ""}
            placeholder="Alaris GH"
          />
        </label>
        <label>
          Manufacturer
          <input
            name="manufacturer"
            defaultValue={initial?.manufacturer ?? ""}
            placeholder="BD"
          />
        </label>
        <label>
          Device supplier
          <input
            name="supplier"
            defaultValue={initial?.supplier ?? ""}
            placeholder="Hospital Biomed Supply Co."
          />
        </label>
        <label>
          Location
          <input
            name="location"
            required
            defaultValue={initial?.location ?? ""}
            placeholder="ICU Bay 3"
          />
        </label>
        {mode === "create" ? (
          <label>
            Status
            <select
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as DeviceStatus)}
            >
              {DEVICE_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            Status
            <input
              value={initial?.status ?? ""}
              disabled
              readOnly
              title="Use Change status on the device page (return-to-service needs senior/admin)"
            />
          </label>
        )}
      </div>
      <label className="notes-field">
        Manufacturer information
        <textarea
          name="manufacturer_info"
          rows={3}
          defaultValue={initial?.manufacturer_info ?? ""}
          placeholder="Model notes, device class, demo manufacturer details (no PHI)"
        />
      </label>
      <label className="notes-field">
        Notes
        <textarea
          name="notes"
          rows={3}
          defaultValue={initial?.notes ?? ""}
          placeholder="Maintenance notes (no patient data)"
        />
      </label>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending
            ? "Saving…"
            : mode === "create"
              ? "Register device"
              : "Save changes"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={pending}
          onClick={() => router.back()}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
