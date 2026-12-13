import Link from "next/link";
import { redirect } from "next/navigation";
import { ScanWorkspace } from "@/components/ScanWorkspace";
import { listDevices, lookupDeviceByScanCode } from "@/lib/devices";
import { normalizeScanCode } from "@/lib/scan-code";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ code?: string }>;
};

export default async function ScanPage({ searchParams }: Props) {
  const { code: raw } = await searchParams;
  const code = normalizeScanCode(raw ?? "");

  if (code) {
    const device = await lookupDeviceByScanCode(code);
    if (device) {
      redirect(`/devices/${device.id}`);
    }
  }

  const devices = await listDevices();
  const demoDevices = devices.slice(0, 3).map((d) => ({
    id: d.id,
    device_id: d.device_id,
    name: d.name,
    qr_payload: d.qr_payload,
  }));

  return (
    <>
      <section className="panel">
        <div className="section-head">
          <div>
            <h1>Scan lookup</h1>
            <p className="muted">
              Scan a QR / barcode with the camera, or enter the payload / device
              ID to open the CIS record.
            </p>
          </div>
        </div>

        {code ? (
          <div className="error-banner" role="alert">
            <strong>Unknown scan code</strong>
            <p style={{ marginTop: "0.35rem" }}>
              No device is registered for{" "}
              <span className="mono">{code}</span>. Check the label or register
              the equipment first.
            </p>
            <p style={{ marginTop: "0.5rem" }}>
              <Link href="/devices/new">Register a device</Link>
              {" · "}
              <Link href="/scan">Clear and try again</Link>
            </p>
          </div>
        ) : null}
      </section>

      <ScanWorkspace initialCode={code} demoDevices={demoDevices} />
    </>
  );
}
