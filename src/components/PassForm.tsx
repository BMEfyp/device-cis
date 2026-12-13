"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Props = { deviceId: number };

export function PassForm({ deviceId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      let certificate_path: string | null = null;
      const file = form.get("certificate");
      if (file instanceof File && file.size > 0) {
        const fd = new FormData();
        fd.set("entity_type", "visit");
        fd.set("entity_id", String(deviceId));
        fd.set("caption", `Pass certificate: ${file.name}`);
        fd.set("file", file);
        const up = await fetch("/api/attachments", { method: "POST", body: fd });
        const upData = (await up.json()) as {
          attachment?: { file_path: string };
          error?: string;
        };
        if (!up.ok || !upData.attachment) {
          throw new Error(upData.error ?? "Certificate upload failed");
        }
        certificate_path = upData.attachment.file_path;
      }

      const response = await fetch(`/api/devices/${deviceId}/passes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pass_type: String(form.get("pass_type")),
          status: String(form.get("status")),
          issued_at: String(form.get("issued_at") || "") || null,
          expires_at: String(form.get("expires_at") || "") || null,
          certificate_path,
          notes: String(form.get("notes") ?? ""),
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
      setPending(false);
    }
  }

  return (
    <form className="device-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Type
          <select name="pass_type" defaultValue="calibration">
            <option value="calibration">calibration</option>
            <option value="inspection">inspection</option>
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue="valid">
            <option value="valid">valid</option>
            <option value="pending">pending</option>
            <option value="expired">expired</option>
          </select>
        </label>
        <label>
          Issued
          <input name="issued_at" type="date" />
        </label>
        <label>
          Expires
          <input name="expires_at" type="date" />
        </label>
      </div>
      <label>
        Certificate PDF / image (optional)
        <input name="certificate" type="file" accept=".pdf,image/*" />
      </label>
      <label className="notes-field">
        Notes
        <textarea name="notes" rows={2} placeholder="No PHI" />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add pass"}
        </button>
      </div>
    </form>
  );
}
