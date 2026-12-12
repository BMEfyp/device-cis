"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeScanCode } from "@/lib/scan-code";

export function ScanLookup({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = normalizeScanCode(code);
    if (!value) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/devices/by-code/${encodeURIComponent(value)}`,
      );
      const data = (await response.json()) as {
        device?: { id: number };
        error?: string;
      };
      if (response.ok && data.device) {
        router.push(`/devices/${data.device.id}`);
        router.refresh();
        return;
      }
      setError(
        data.error === "Unknown scan code"
          ? `No device found for “${value}”.`
          : data.error ?? "Lookup failed",
      );
    } catch {
      setError("Network error during lookup");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="scan-lookup" onSubmit={onSubmit}>
      <label htmlFor="scan-code">QR payload or device ID</label>
      <div className="scan-row">
        <input
          id="scan-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. CIS-QR-INF-1001 or INF-1001"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Looking up…" : "Open device"}
        </button>
      </div>
      {error ? (
        <p className="form-error" role="alert" style={{ marginTop: "0.65rem" }}>
          {error}
        </p>
      ) : null}
    </form>
  );
}
