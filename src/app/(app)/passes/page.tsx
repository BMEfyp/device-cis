import Link from "next/link";
import { formatDateOnly } from "@/lib/device-types";
import { listAllPasses } from "@/lib/ops";
import { safeHref } from "@/lib/safe-href";

export const dynamic = "force-dynamic";

export default async function PassesPage() {
  const passes = await listAllPasses();
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <h1>Calibration / inspection passes</h1>
          <p className="muted">
            Status and expiry across the fleet. Upload certificates from the
            device page (senior/admin).
          </p>
        </div>
      </div>
      {passes.length === 0 ? (
        <p className="empty-state">No passes recorded.</p>
      ) : (
        <table className="device-table">
          <thead>
            <tr>
              <th>Device</th>
              <th>Type</th>
              <th>Status</th>
              <th>Issued</th>
              <th>Expires</th>
              <th>Certificate</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {passes.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/devices/${p.device_id}`}>{p.device_code}</Link>
                  <div className="muted">{p.device_name}</div>
                </td>
                <td>{p.pass_type}</td>
                <td>
                  <span className={`pass-badge pass-${p.status}`}>
                    {p.status}
                  </span>
                </td>
                <td className="mono">{formatDateOnly(p.issued_at)}</td>
                <td className="mono">{formatDateOnly(p.expires_at)}</td>
                <td>
                  {safeHref(p.certificate_path) ? (
                    <a href={safeHref(p.certificate_path) ?? undefined} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{p.notes || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
