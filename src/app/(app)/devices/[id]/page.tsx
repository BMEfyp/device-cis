import Link from "next/link";
import { notFound } from "next/navigation";
import { AttachmentUpload } from "@/components/AttachmentUpload";
import { DeviceStatusControls } from "@/components/DeviceStatusControls";
import { LinkPartForm } from "@/components/LinkPartForm";
import { MaintenanceForm } from "@/components/MaintenanceForm";
import { PassForm } from "@/components/PassForm";
import { PmForm } from "@/components/PmForm";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkOrderCreateForm } from "@/components/WorkOrderCreateForm";
import { WorkOrderStatusControls } from "@/components/WorkOrderStatusControls";
import { getSession } from "@/lib/auth";
import {
  formatDateOnly,
  formatTimestamp,
  pmResultLabel,
} from "@/lib/device-types";
import { getDeviceById } from "@/lib/devices";
import { safeHref } from "@/lib/safe-href";
import {
  classifyPmDue,
  listAttachments,
  listPassesForDevice,
  listSpareParts,
  listWorkOrders,
} from "@/lib/ops";
import { canEditParts, canManagePasses, roleLabel } from "@/lib/roles";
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

  const session = await getSession();
  const role = session?.role ?? "tech";

  const [manuals, history, inspections, passes, tickets, parts] =
    await Promise.all([
      listManualsForDevice(id),
      listMaintenanceForDevice(id),
      listPmInspectionsForDevice(id),
      listPassesForDevice(id),
      listWorkOrders(id),
      listSpareParts(device.model),
    ]);

  const ticketAttachments = await Promise.all(
    tickets.slice(0, 5).map(async (t) => ({
      ticketId: t.id,
      files: await listAttachments("work_order", t.id),
    })),
  );
  const visitFiles = await listAttachments("visit", id);
  const pmBucket = classifyPmDue(device.next_pm_due ?? null);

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
            <dt>Your role</dt>
            <dd>{roleLabel(role)}</dd>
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
            <dt>Last PM</dt>
            <dd>
              {device.last_pm_at ? formatTimestamp(device.last_pm_at) : "—"}
            </dd>
          </div>
          <div className="detail-item">
            <dt>Next PM due</dt>
            <dd>
              <span className="mono">
                {formatDateOnly(device.next_pm_due)}
              </span>{" "}
              <span className={`pm-due-badge ${pmBucket}`}>
                {pmBucket === "overdue"
                  ? "Overdue"
                  : pmBucket === "due_this_week"
                    ? "This week"
                    : pmBucket === "upcoming"
                      ? "Upcoming"
                      : "None"}
              </span>
            </dd>
          </div>
          <div className="detail-item">
            <dt>QR / barcode payload</dt>
            <dd className="mono">{device.qr_payload}</dd>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <dt>Manufacturer information</dt>
            <dd>
              {device.manufacturer_info?.trim()
                ? device.manufacturer_info
                : "—"}
            </dd>
          </div>
          <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
            <dt>Notes</dt>
            <dd>{device.notes?.trim() ? device.notes : "—"}</dd>
          </div>
        </dl>

        <div className="subsection">
          <h3>Change status (return-to-service needs senior/admin)</h3>
          <DeviceStatusControls
            deviceId={device.id}
            status={device.status}
            role={role}
          />
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Service manuals</h2>
            <p className="muted">
              Local CIS extracts plus external manufacturer links when available.
            </p>
          </div>
        </div>
        {manuals.length === 0 ? (
          <p className="empty-state">No manuals attached yet.</p>
        ) : (
          <ul className="manual-list">
            {manuals.map((manual) => {
              const href = safeHref(manual.file_path);
              const external = href ? /^https?:\/\//i.test(href) : false;
              if (!href) return null;
              return (
                <li key={manual.id}>
                  <a
                    className="btn btn-primary"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {external
                      ? `Open external manual — ${manual.title}`
                      : `Open PDF — ${manual.title}`}
                  </a>
                  <p className="muted">{manual.description}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Calibration / inspection passes</h2>
            <p className="muted">Status, expiry, optional certificate upload.</p>
          </div>
        </div>
        {passes.length === 0 ? (
          <p className="empty-state">No passes yet.</p>
        ) : (
          <table className="device-table">
            <thead>
              <tr>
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
                      <a
                        href={safeHref(p.certificate_path) ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                      >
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
        {canManagePasses(role) ? (
          <div className="subsection">
            <h3>Add pass (senior/admin)</h3>
            <PassForm deviceId={device.id} />
          </div>
        ) : (
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            Only senior/admin can add or upload pass certificates.
          </p>
        )}
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Fault / work orders</h2>
            <p className="muted">Tickets for this device.</p>
          </div>
        </div>
        {tickets.length === 0 ? (
          <p className="empty-state">No open history for this device.</p>
        ) : (
          <table className="device-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Symptom</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions / parts</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => {
                const files =
                  ticketAttachments.find((x) => x.ticketId === t.id)?.files ??
                  [];
                return (
                  <tr key={t.id}>
                    <td className="mono">#{t.id}</td>
                    <td>
                      {t.symptom}
                      {files.length > 0 ? (
                        <div className="muted">
                          Attachments:{" "}
                          {files.map((f) => {
                            const href = safeHref(f.file_path);
                            if (!href) return null;
                            return (
                            <a
                              key={f.id}
                              href={href}
                              target="_blank"
                              rel="noreferrer"
                              style={{ marginRight: "0.5rem" }}
                            >
                              {f.caption || "file"}
                            </a>
                            );
                          })}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <span className={`prio-badge prio-${t.priority}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td>{t.status}</td>
                    <td>
                      <WorkOrderStatusControls
                        id={t.id}
                        status={t.status}
                        role={role}
                      />
                      <div className="subsection" style={{ marginTop: "0.5rem" }}>
                        <LinkPartForm
                          workOrderId={t.id}
                          parts={parts}
                          canLink={canEditParts(role)}
                        />
                        <AttachmentUpload
                          entityType="work_order"
                          entityId={t.id}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <div className="subsection">
          <h3>Open new ticket</h3>
          <WorkOrderCreateForm devices={[]} fixedDeviceId={device.id} />
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Parts for model {device.model}</h2>
            <p className="muted">Spares available for CM jobs on this model.</p>
          </div>
          <Link className="btn btn-ghost" href="/parts">
            All parts
          </Link>
        </div>
        {parts.length === 0 ? (
          <p className="empty-state">No parts listed for this model.</p>
        ) : (
          <table className="device-table">
            <thead>
              <tr>
                <th>Part #</th>
                <th>Name</th>
                <th>On hand</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{p.part_number}</td>
                  <td>{p.name}</td>
                  <td>{p.quantity_on_hand}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Visit photo / attachment log</h2>
            <p className="muted">Equipment photos only — no PHI.</p>
          </div>
        </div>
        {visitFiles.length === 0 ? (
          <p className="empty-state">No visit attachments yet.</p>
        ) : (
          <ul className="manual-list">
            {visitFiles.map((f) => {
              const href = safeHref(f.file_path);
              if (!href) return null;
              return (
              <li key={f.id}>
                <a href={href} target="_blank" rel="noreferrer">
                  {f.caption || f.file_path}
                </a>
                <p className="muted">
                  {f.uploaded_by} · {formatTimestamp(f.created_at)}
                </p>
              </li>
              );
            })}
          </ul>
        )}
        <AttachmentUpload entityType="visit" entityId={device.id} />
      </section>

      <section className="panel">
        <div className="section-head">
          <div>
            <h2>PM form</h2>
            <p className="muted">
              Device-specific checklist — Pass / Fail / N/A. Submitting as
              senior/admin updates next PM due.
            </p>
          </div>
        </div>
        <PmForm
          deviceId={device.id}
          deviceCode={device.device_id}
          deviceName={device.name}
          deviceModel={device.model}
        />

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
                    {row.notes ? <div className="muted">{row.notes}</div> : null}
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
