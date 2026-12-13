import { sql } from "./db";

export type AuditEntry = {
  id: number;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string;
  detail: string;
  created_at: string | Date;
};

export async function writeAudit(input: {
  actor: string;
  action: string;
  entity_type: string;
  entity_id?: string | number;
  detail?: string;
}): Promise<void> {
  await sql(
    `INSERT INTO audit_log (actor, action, entity_type, entity_id, detail)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      input.actor,
      input.action,
      input.entity_type,
      String(input.entity_id ?? ""),
      input.detail ?? "",
    ],
  );
}

export async function listAudit(limit = 100): Promise<AuditEntry[]> {
  return sql<AuditEntry>(
    `SELECT id, actor, action, entity_type, entity_id, detail, created_at
     FROM audit_log
     ORDER BY created_at DESC, id DESC
     LIMIT $1`,
    [limit],
  );
}
