import Link from "next/link";
import { formatDateOnly, formatTimestamp } from "@/lib/device-types";
import { classifyPmDue, listPmSchedule } from "@/lib/ops";

export const dynamic = "force-dynamic";

export default async function PmSchedulePage() {
  const rows = await listPmSchedule();
  const overdue = rows.filter((r) => classifyPmDue(r.next_pm_due) === "overdue");
  const dueWeek = rows.filter(
    (r) => classifyPmDue(r.next_pm_due) === "due_this_week",
  );
  const upcoming = rows.filter((r) => classifyPmDue(r.next_pm_due) === "upcoming");

  return (
    <div className="detail-stack">
      <section className="panel">
        <div className="section-head">
          <div>
            <h1>PM schedule dashboard</h1>
            <p className="muted">
              Last / next due dates — overdue and due this week highlighted.
            </p>
          </div>
        </div>
        <div className="stat-row">
          <div className="stat-chip overdue">
            <strong>{overdue.length}</strong> Overdue
          </div>
          <div className="stat-chip due-week">
            <strong>{dueWeek.length}</strong> Due this week
          </div>
          <div className="stat-chip upcoming">
            <strong>{upcoming.length}</strong> Upcoming
          </div>
        </div>
      </section>

      <ScheduleTable title="Overdue" rows={overdue} empty="No overdue PM." />
      <ScheduleTable
        title="Due this week"
        rows={dueWeek}
        empty="Nothing due this week."
      />
      <ScheduleTable title="Upcoming" rows={upcoming} empty="No upcoming PM." />
      <ScheduleTable
        title="All devices"
        rows={rows}
        empty="No devices."
        showAll
      />
    </div>
  );
}

function ScheduleTable({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: Awaited<ReturnType<typeof listPmSchedule>>;
  empty: string;
  showAll?: boolean;
}) {
  return (
    <section className="panel">
      <div className="section-head">
        <h2>{title}</h2>
        <span className="muted">{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="empty-state">{empty}</p>
      ) : (
        <table className="device-table">
          <thead>
            <tr>
              <th>Device</th>
              <th>Location</th>
              <th>Last PM</th>
              <th>Next due</th>
              <th>Interval</th>
              <th>Bucket</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const bucket = classifyPmDue(row.next_pm_due);
              return (
                <tr key={row.id}>
                  <td>
                    <Link href={`/devices/${row.id}`}>
                      {row.device_id} — {row.name}
                    </Link>
                    <div className="muted">{row.model}</div>
                  </td>
                  <td>{row.location}</td>
                  <td>
                    {row.last_pm_at ? formatTimestamp(row.last_pm_at) : "—"}
                  </td>
                  <td className="mono">{formatDateOnly(row.next_pm_due)}</td>
                  <td>{row.pm_interval_days}d</td>
                  <td>
                    <span className={`pm-due-badge ${bucket}`}>
                      {bucket === "overdue"
                        ? "Overdue"
                        : bucket === "due_this_week"
                          ? "This week"
                          : bucket === "upcoming"
                            ? "Upcoming"
                            : "None"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
