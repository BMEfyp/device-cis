import Link from "next/link";
import { notFound } from "next/navigation";
import { MaintenanceForm } from "@/components/MaintenanceForm";
import { PmForm } from "@/components/PmForm";
import { StatusBadge } from "@/components/StatusBadge";
import { formatTimestamp, pmResultLabel } from "@/lib/device-types";
import { getDeviceById } from "@/lib/devices";
import {
  listMaintenanceForDevice,
  listManualsForDevice,
  listPmInspectionsForDevice,
} from "@/lib/support";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function DeviceDetailPage({ params }: Props) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isFinite(id)) notFound();

  const device = await getDeviceById(id);
  if (!device) notFound();

  const [manuals, history, inspections] = await Promise.all([
    listManualsForDevice(id),
    listMaintenanceForDevice(id),
    listPmInspectionsForDevice(id),
  ]);

  return (
    <div className="detail-stack">
      <section className="panel">
        <div className="section-head">
          <div>
            <h1>{device.name}</h1>
            <p className="muted">
              <span className="mono">{device.device_id}</span> · {device.model}
              {device.manufacturer ? ` · ${device.manufacturer}` : ""}
            </p>
          </div>
          <div className="nav-links">
            <Link className="btn btn-ghost" href="/">
              Back to list
            </Link>
            <Link className="btn btn-primary" href={`/devices/${device.id}/edit`}>
              Edit
            </Link>
          </div>
        </div>

        <dl className="detail-grid">
          <div className="detail-item">
            <dt>Status</dt>
            <dd>
              <StatusBadge status={device.status} />
            </dd>
          </div>
          <div className="detail-item">
            <dt>Location</dt>
            <dd>{device.location}</dd>
          </div>
          <div className="detail-item">
            <dt>Serial number</dt>
            <dd className="mono">{device.serial_number || "—"}</dd>
          </div>
          <div className="detail-item">
            <dt>Device supplier</dt>
            <dd>{device.supplier || "—"}</dd>
          </div>
          <div className="detail-item">
            <dt>Manufacturer</dt>
            <dd>{device.manufacturer || "—"}</dd>
          </div>
          <div className="detail-item">
            <dt>QR / barcode payload</dt>
            <dd className="mono">{device.qr_payload}</dd>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <dt>Manufacturer information</dt>
            <dd>
              {device.manufacturer_info?.trim() ? device.manufacturer_info : "—"}
            </dd>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <dt>Notes</dt>
            <dd>{device.notes?.trim() ? device.notes : "—"}</dd>
          </div>
          <div className="detail-item">
            <dt>Updated</dt>
            <dd>{formatTimestamp(device.updated_at)}</dd>
          </div>
        </dl>

        <div className="qr-callout">
          <strong>Printable scan string</strong>
          <p className="mono">{device.qr_payload}</p>
          <p className="muted" style={{ marginTop: "0.45rem" }}>
            Also resolves serial{" "}
            <span className="mono">{device.serial_number || "—"}</span> via scan
            lookup.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Service manuals</h2>
            <p className="muted">Sample PDF only — for demonstration.</p>
          </div>
        </div>
        {manuals.length === 0 ? (
          <p className="empty-state">No manuals attached yet.</p>
        ) : (
          <ul className="manual-list">
            {manuals.map((manual) => (
              <li key={manual.id}>
                <a
                  className="btn btn-primary"
                  href={manual.file_path}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open PDF — {manual.title}
                </a>
                <p className="muted">{manual.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>PM form</h2>
            <p className="muted">
              Checklist with Pass / Fail / N/A for each item.
            </p>
          </div>
        </div>
        <PmForm deviceId={device.id} />

        <div className="subsection">
          <h3>Past PM inspections</h3>
          {inspections.length === 0 ? (
            <p className="empty-state">No PM inspections recorded yet.</p>
          ) : (
            <div className="history-list">
              {inspections.map((insp) => (
                <article key={insp.id} className="history-card">
                  <header>
                    <strong>{insp.title}</strong>
                    <span className="muted">
                      {formatTimestamp(insp.inspected_at)}
                      {insp.inspector ? ` · ${insp.inspector}` : ""}
                    </span>
                  </header>
                  <ul className="pm-history-items">
                    {(insp.items ?? []).map((item) => (
                      <li key={item.id}>
                        <span>{item.item_label}</span>
                        <span className={`pm-badge pm-${item.result}`}>
                          {pmResultLabel(item.result)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {insp.notes ? <p className="muted">{insp.notes}</p> : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Maintenance history</h2>
            <p className="muted">PM (preventive) and CM (corrective) work done.</p>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="empty-state">No maintenance records yet.</p>
        ) : (
          <table className="device-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Type</th>
                <th>Work done</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.id}>
                  <td>{formatTimestamp(row.performed_at)}</td>
                  <td>
                    <span className={`work-badge work-${row.work_type}`}>
                      {row.work_type}
                    </span>
                  </td>
                  <td>
                    <div>{row.work_done}</div>
                    {row.notes ? (
                      <div className="muted">{row.notes}</div>
                    ) : null}
                  </td>
                  <td>{row.performed_by || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="subsection">
          <h3>Add history record</h3>
          <MaintenanceForm deviceId={device.id} />
        </div>
      </section>
    </div>
  );
}
