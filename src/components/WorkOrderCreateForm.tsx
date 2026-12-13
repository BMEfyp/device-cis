"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  devices: { id: number; label: string }[];
  fixedDeviceId?: number;
};

export function WorkOrderCreateForm({ devices, fixedDeviceId }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_id: fixedDeviceId ?? Number(form.get("device_id")),
          symptom: String(form.get("symptom") ?? ""),
          priority: String(form.get("priority") ?? "medium"),
          assignee: String(form.get("assignee") ?? ""),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Failed");
        setPending(false);
        return;
      }
      (event.target as HTMLFormElement).reset();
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
        {!fixedDeviceId ? (
          <label>
            Device
            <select name="device_id" required defaultValue="">
              <option value="" disabled>
                Select device
              </option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          Priority
          <select name="priority" defaultValue="medium">
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
            <option value="critical">critical</option>
          </select>
        </label>
        <label>
          Assignee
          <input name="assignee" placeholder="tech / senior" />
        </label>
      </div>
      <label className="notes-field">
        Symptom
        <textarea
          name="symptom"
          rows={3}
          required
          placeholder="Describe the fault (no patient data)"
        />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Opening…" : "Open ticket"}
        </button>
      </div>
    </form>
  );
}
