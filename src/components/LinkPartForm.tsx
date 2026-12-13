"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Part = { id: number; part_number: string; name: string };

type Props = {
  workOrderId: number;
  parts: Part[];
  canLink: boolean;
};

export function LinkPartForm({ workOrderId, parts, canLink }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/work-orders/${workOrderId}/parts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spare_part_id: Number(form.get("spare_part_id")),
          qty_used: Number(form.get("qty_used") || 1),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Failed");
        setPending(false);
        return;
      }
      setPending(false);
      router.refresh();
    } catch {
      setError("Network error");
      setPending(false);
    }
  }

  if (!canLink) {
    return (
      <p className="muted">Only an admin can record parts used on a ticket.</p>
    );
  }

  if (parts.length === 0) {
    return <p className="muted">No spare parts defined for this model.</p>;
  }

  return (
    <form className="device-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Spare part (CM)
          <select name="spare_part_id" required>
            {parts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.part_number} — {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Qty used
          <input name="qty_used" type="number" min={1} defaultValue={1} />
        </label>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Linking…" : "Use part on ticket"}
        </button>
      </div>
    </form>
  );
}
