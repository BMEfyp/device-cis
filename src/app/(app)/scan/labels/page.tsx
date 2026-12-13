import Link from "next/link";
import { DemoQrCodes } from "@/components/DemoQrCodes";
import { listDevices } from "@/lib/devices";

export const dynamic = "force-dynamic";

export default async function ScanLabelsPage() {
  const devices = await listDevices();
  const demoDevices = devices.slice(0, 3).map((d) => ({
    id: d.id,
    device_id: d.device_id,
    name: d.name,
    qr_payload: d.qr_payload,
  }));

  return (
    <div className="labels-page">
      <section className="panel">
        <div className="section-head">
          <div>
            <h1>Demo QR labels</h1>
            <p className="muted">
              Open this page on a second phone or laptop, then scan with the
              camera page on your Hololens-test phone.
            </p>
          </div>
          <Link className="btn btn-primary" href="/scan/camera">
            Open camera scanner
          </Link>
        </div>
        <p className="sample-note">
          Primary demo payload: <code className="mono">CIS-QR-INF-1001</code>
        </p>
      </section>
      <section className="panel">
        <DemoQrCodes devices={demoDevices} large />
      </section>
    </div>
  );
}
