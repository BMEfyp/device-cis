"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { WORK_TYPES, type WorkType } from "@/lib/device-types";

type Props = { deviceId: number };

export function MaintenanceForm({ deviceId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workType, setWorkType] = useState<WorkType>("PM");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/devices/${deviceId}/maintenance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          work_type: workType,
          work_done: String(form.get("work_done") ?? ""),
          performed_by: String(form.get("performed_by") ?? ""),
          notes: String(form.get("notes") ?? ""),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Save failed");
        setPending(false);
        return;
      }
      (event.target as HTMLFormElement).reset();
      setWorkType("PM");
      setPending(false);
      router.refresh();
    } catch {
      setError("Network error");
      setPending(false);
    }
  }

  return (
    <form className="device-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Type
          <select
            value={workType}
            onChange={(e) => setWorkType(e.target.value as WorkType)}
          >
            {WORK_TYPES.map((value) => (
              <option key={value} value={value}>
                {value === "PM" ? "PM — Preventive" : "CM — Corrective"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Performed by
          <input name="performed_by" placeholder="Tech. name" />
        </label>
      </div>
      <label className="notes-field">
        Work done
        <textarea
          name="work_done"
          rows={3}
          required
          placeholder="Describe maintenance work performed"
        />
      </label>
      <label className="notes-field">
        Notes
        <textarea name="notes" rows={2} placeholder="Optional" />
      </label>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Add history record"}
        </button>
      </div>
    </form>
  );
}
