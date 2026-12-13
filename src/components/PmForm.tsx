"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PmResult } from "@/lib/device-types";
import { getPmChecklistForDevice } from "@/lib/pm-checklists";

type Props = {
  deviceId: number;
  deviceCode: string;
  deviceName: string;
  deviceModel: string;
};

export function PmForm({
  deviceId,
  deviceCode,
  deviceName,
  deviceModel,
}: Props) {
  const router = useRouter();
  const checklist = useMemo(
    () =>
      getPmChecklistForDevice({
        device_id: deviceCode,
        name: deviceName,
        model: deviceModel,
      }),
    [deviceCode, deviceName, deviceModel],
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<PmResult[]>(() =>
    checklist.items.map(() => "pass" as PmResult),
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const items = checklist.items.map((label, index) => ({
      item_label: label,
      result: results[index],
      item_notes: "",
    }));

    try {
      const response = await fetch(`/api/devices/${deviceId}/pm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: String(form.get("title") ?? checklist.title),
          inspector: String(form.get("inspector") ?? ""),
          notes: String(form.get("notes") ?? ""),
          items,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Save failed");
        setPending(false);
        return;
      }
      (event.target as HTMLFormElement).reset();
      setResults(checklist.items.map(() => "pass" as PmResult));
      setPending(false);
      router.refresh();
    } catch {
      setError("Network error");
      setPending(false);
    }
  }

  return (
    <form className="device-form pm-form" onSubmit={onSubmit}>
      <p className="sample-note">
        Checklist for <strong>{deviceName}</strong> (
        <span className="mono">{deviceCode}</span>
        ) — each test is Pass / Fail / N/A (no per-item typing).
      </p>
      <div className="form-grid">
        <label>
          Checklist title
          <input name="title" defaultValue={checklist.title} required />
        </label>
        <label>
          Inspector
          <input name="inspector" placeholder="Tech. name" />
        </label>
      </div>

      <div className="pm-checklist">
        {checklist.items.map((label, index) => (
          <div key={label} className="pm-row">
            <div className="pm-row-main">
              <span className="pm-item-label">
                <span className="pm-item-num">{index + 1}.</span> {label}
              </span>
              <div className="pm-choices" role="group" aria-label={label}>
                {(["pass", "fail", "na"] as PmResult[]).map((value) => (
                  <label key={value} className={`pm-choice pm-${value}`}>
                    <input
                      type="radio"
                      name={`result_${index}`}
                      checked={results[index] === value}
                      onChange={() =>
                        setResults((prev) => {
                          const next = [...prev];
                          next[index] = value;
                          return next;
                        })
                      }
                    />
                    {value === "pass"
                      ? "Pass"
                      : value === "fail"
                        ? "Fail"
                        : "N/A"}
                  </label>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <label className="notes-field">
        Overall notes (optional)
        <textarea name="notes" rows={2} placeholder="Summary only (no PHI)" />
      </label>

      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Submit PM form"}
        </button>
      </div>
    </form>
  );
}
