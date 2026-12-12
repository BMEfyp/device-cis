"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_PM_CHECKLIST,
  type PmResult,
} from "@/lib/device-types";

type Props = { deviceId: number };

export function PmForm({ deviceId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<PmResult[]>(
    DEFAULT_PM_CHECKLIST.map(() => "pass"),
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const items = DEFAULT_PM_CHECKLIST.map((label, index) => ({
      item_label: label,
      result: results[index],
      item_notes: String(form.get(`note_${index}`) ?? ""),
    }));

    try {
      const response = await fetch(`/api/devices/${deviceId}/pm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: String(form.get("title") ?? "Preventive maintenance checklist"),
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
      setResults(DEFAULT_PM_CHECKLIST.map(() => "pass"));
      setPending(false);
      router.refresh();
    } catch {
      setError("Network error");
      setPending(false);
    }
  }

  return (
    <form className="device-form pm-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Checklist title
          <input
            name="title"
            defaultValue="Preventive maintenance checklist"
            required
          />
        </label>
        <label>
          Inspector
          <input name="inspector" placeholder="Tech. name" />
        </label>
      </div>

      <div className="pm-checklist">
        {DEFAULT_PM_CHECKLIST.map((label, index) => (
          <div key={label} className="pm-row">
            <div className="pm-row-main">
              <span>{label}</span>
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
                    {value === "pass" ? "Pass" : value === "fail" ? "Fail" : "N/A"}
                  </label>
                ))}
              </div>
            </div>
            <input
              name={`note_${index}`}
              placeholder="Optional item note"
              className="pm-item-note"
            />
          </div>
        ))}
      </div>

      <label className="notes-field">
        Overall notes
        <textarea name="notes" rows={2} placeholder="Summary (no PHI)" />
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
