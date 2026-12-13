import Link from "next/link";
import { ScanLookup } from "@/components/ScanLookup";
import { StatusBadge } from "@/components/StatusBadge";
import { listDevices } from "@/lib/devices";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const devices = await listDevices();

  return (
    <>
      <section className="panel">
        <div className="section-head">
          <div>
            <h1>Device registry</h1>
            <p className="muted">
              Register equipment, print QR payloads, open the matching CIS page.
            </p>
          </div>
          <Link className="btn btn-primary" href="/devices/new">
            New device
          </Link>
        </div>
        <p className="sample-note">
          Sample data seeded for demo — open{" "}
          <Link href="/scan">Scan lookup</Link> for camera + demonstration QR
          labels, or try payload <code className="mono">CIS-QR-INF-1001</code>.
        </p>
        <ScanLookup />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>All devices</h2>
          <span className="muted">{devices.length} records</span>
        </div>
        {devices.length === 0 ? (
          <p className="empty-state">
            No devices yet. Register the first piece of equipment to begin.
          </p>
        ) : (
          <table className="device-table">
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Name / model</th>
                <th>Serial</th>
                <th>Location</th>
                <th>Status</th>
                <th>QR payload</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((device) => (
                <tr key={device.id}>
                  <td>
                    <Link href={`/devices/${device.id}`}>{device.device_id}</Link>
                  </td>
                  <td>
                    <div>{device.name}</div>
                    <div className="muted">
                      {device.model}
                      {device.manufacturer ? ` · ${device.manufacturer}` : ""}
                    </div>
                  </td>
                  <td className="mono">{device.serial_number || "—"}</td>
                  <td>{device.location}</td>
                  <td>
                    <StatusBadge status={device.status} />
                  </td>
                  <td className="mono">{device.qr_payload}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
