"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  entityType: "work_order" | "maintenance" | "visit";
  entityId: number;
};

export function AttachmentUpload({ entityType, entityId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    form.set("entity_type", entityType);
    form.set("entity_id", String(entityId));
    try {
      const response = await fetch("/api/attachments", {
        method: "POST",
        body: form,
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Upload failed");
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
      <p className="sample-note">
        Photos / files for this ticket or visit — equipment only, no PHI.
      </p>
      <label>
        File
        <input name="file" type="file" accept="image/*,.pdf" required />
      </label>
      <label>
        Caption
        <input name="caption" placeholder="e.g. Door latch wear" />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Uploading…" : "Add attachment"}
        </button>
      </div>
    </form>
  );
}
