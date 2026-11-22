import { randomUUID } from "node:crypto";
import { run } from "@/lib/db";

/**
 * Records who changed a sensitive record (attendance, fees, meeting links,
 * published reports). Detail is short structured text, never a secret.
 */
export function recordAudit(entry: {
  actorUserId: string;
  action: string;
  entity: string;
  entityId: string;
  detail?: string;
}): void {
  run(
    `INSERT INTO audit_log (id, actor_user_id, action, entity, entity_id, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    entry.actorUserId,
    entry.action,
    entry.entity,
    entry.entityId,
    entry.detail ?? null,
    new Date().toISOString(),
  );
}
