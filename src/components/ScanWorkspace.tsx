"use client";

import dynamic from "next/dynamic";
import { ScanLookup } from "@/components/ScanLookup";
import { DemoQrCodes, type DemoLabel } from "@/components/DemoQrCodes";

const CameraScanner = dynamic(
  () =>
    import("@/components/CameraScanner").then((mod) => mod.CameraScanner),
  {
    ssr: false,
    loading: () => (
      <p className="muted">Loading camera scanner…</p>
    ),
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
        <CameraScanner />
      </div>

      <div className="panel">
        <div className="section-head">
          <div>
            <h2>Type or paste code</h2>
            <p className="muted">
              Use QR payload or device ID / serial-style ID when the camera is
              unavailable.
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
