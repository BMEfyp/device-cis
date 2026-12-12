"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ScanLookup } from "@/components/ScanLookup";
import { DemoQrCodes, type DemoLabel } from "@/components/DemoQrCodes";

const CameraScanner = dynamic(
  () =>
    import("@/components/CameraScanner").then((mod) => mod.CameraScanner),
  {
    ssr: false,
    loading: () => <p className="muted">Loading camera…</p>,
  },
);

type Props = {
  initialCode?: string;
  demoDevices: DemoLabel[];
};

export function ScanWorkspace({ initialCode = "", demoDevices }: Props) {
  return (
    <div className="scan-workspace">
      <div className="panel">
        <p className="sample-note">
          Camera-first page:{" "}
          <Link href="/scan/camera">
            <strong>/scan/camera</strong>
          </Link>
          {" · "}
          Labels for a second screen:{" "}
          <Link href="/scan/labels">
            <strong>/scan/labels</strong>
          </Link>
        </p>
        <CameraScanner />
      </div>

      <div className="panel">
        <div className="section-head">
          <div>
            <h2>Type code (fallback)</h2>
            <p className="muted">
              Only if camera is blocked — QR payload, device ID, or serial.
            </p>
          </div>
        </div>
        <ScanLookup initialCode={initialCode} />
      </div>

      <div className="panel">
        <DemoQrCodes devices={demoDevices} />
      </div>
    </div>
  );
}
