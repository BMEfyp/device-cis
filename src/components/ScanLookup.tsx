"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function ScanLookup({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = code.trim();
    if (!value) return;
    router.push(`/scan?code=${encodeURIComponent(value)}`);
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
        <button type="submit" className="btn btn-primary">
          Open device
        </button>
      </div>
    </form>
  );
}
