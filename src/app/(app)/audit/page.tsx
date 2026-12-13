import { listAudit } from "@/lib/audit";
import { formatTimestamp } from "@/lib/device-types";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const entries = await listAudit(150);
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <h1>Audit trail</h1>
          <p className="muted">
            Who changed device status, submitted PM, opened tickets, or uploaded
            attachments.
          </p>
        </div>
      </div>
      {entries.length === 0 ? (
        <p className="empty-state">No audit events yet.</p>
      ) : (
        <table className="device-table">
          <thead>
            <tr>
              <th>When</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td>{formatTimestamp(e.created_at)}</td>
                <td className="mono">{e.actor}</td>
                <td>{e.action}</td>
                <td className="mono">
                  {e.entity_type}:{e.entity_id}
                </td>
                <td>{e.detail || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
