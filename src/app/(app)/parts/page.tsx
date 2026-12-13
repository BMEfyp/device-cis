import { listSpareParts } from "@/lib/ops";

export const dynamic = "force-dynamic";

export default async function PartsPage() {
  const parts = await listSpareParts();
  const byModel = new Map<string, typeof parts>();
  for (const part of parts) {
    const list = byModel.get(part.model_key) ?? [];
    list.push(part);
    byModel.set(part.model_key, list);
  }

  return (
    <div className="detail-stack">
      <section className="panel">
        <div className="section-head">
          <div>
            <h1>Parts & spares by model</h1>
            <p className="muted">
              Stock list for CM jobs. Link parts to a work order from the ticket
              or device page.
            </p>
          </div>
        </div>
      </section>
      {[...byModel.entries()].map(([model, rows]) => (
        <section className="panel" key={model}>
          <div className="section-head">
            <h2>{model}</h2>
            <span className="muted">{rows.length} SKUs</span>
          </div>
          <table className="device-table">
            <thead>
              <tr>
                <th>Part #</th>
                <th>Name</th>
                <th>On hand</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{p.part_number}</td>
                  <td>{p.name}</td>
                  <td>{p.quantity_on_hand}</td>
                  <td>{p.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
