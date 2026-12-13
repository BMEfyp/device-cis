import Link from "next/link";
import { WorkOrderCreateForm } from "@/components/WorkOrderCreateForm";
import { WorkOrderStatusControls } from "@/components/WorkOrderStatusControls";
import { getSession } from "@/lib/auth";
import { formatTimestamp } from "@/lib/device-types";
import { listDevices } from "@/lib/devices";
import { listWorkOrders } from "@/lib/ops";

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
  const [orders, devices, session] = await Promise.all([
    listWorkOrders(),
    listDevices(),
    getSession(),
  ]);

  return (
    <div className="detail-stack">
      <section className="panel">
        <div className="section-head">
          <div>
            <h1>Fault / work-order tickets</h1>
            <p className="muted">
              Open issues on a device — symptom, priority, assignee, status.
            </p>
          </div>
        </div>
        <WorkOrderCreateForm
          devices={devices.map((d) => ({
            id: d.id,
            label: `${d.device_id} — ${d.name}`,
          }))}
        />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>Open queue</h2>
          <span className="muted">{orders.length} tickets</span>
        </div>
        {orders.length === 0 ? (
          <p className="empty-state">No tickets yet.</p>
        ) : (
          <table className="device-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Device</th>
                <th>Symptom</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Status</th>
                <th>Updated</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="mono">#{o.id}</td>
                  <td>
                    <Link href={`/devices/${o.device_id}`}>
                      {o.device_code}
                    </Link>
                    <div className="muted">{o.device_name}</div>
                  </td>
                  <td>{o.symptom}</td>
                  <td>
                    <span className={`prio-badge prio-${o.priority}`}>
                      {o.priority}
                    </span>
                  </td>
                  <td className="mono">{o.assignee || "—"}</td>
                  <td>{o.status}</td>
                  <td>{formatTimestamp(o.updated_at)}</td>
                  <td>
                    <WorkOrderStatusControls
                      id={o.id}
                      status={o.status}
                      role={session?.role ?? "tech"}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
