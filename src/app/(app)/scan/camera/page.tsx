import Link from "next/link";
import { CameraScanClient } from "@/components/CameraScanClient";

export const dynamic = "force-dynamic";

export default function CameraScanPage() {
  return (
    <div className="camera-page">
      <section className="panel camera-panel">
        <div className="section-head">
          <div>
            <h1>Camera → CIS</h1>
            <p className="muted">
              Scan a device QR with your phone camera to open the maintenance
              record.
            </p>
          </div>
          <div className="nav-links">
            <Link className="btn btn-ghost" href="/scan/labels">
              Show demo QR labels
            </Link>
            <Link className="btn btn-ghost" href="/scan">
              All scan options
            </Link>
          </div>
        </div>
        <CameraScanClient />
      </section>
    </div>
  );
}
