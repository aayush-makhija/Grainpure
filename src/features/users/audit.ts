import { db } from "@/src/db";
import { auditEvents } from "@/src/db/schema";
import { auditDetails } from "@/src/lib/audit-log";

export type AuditExecutor = Pick<typeof db, "insert">;

export async function recordUserAudit(
  input: {
    actorId: string;
    actorRole: string;
    eventType: string;
    entityId: string;
    details?: Record<string, unknown>;
  },
  executor: AuditExecutor = db,
) {
  await executor.insert(auditEvents).values({
    actorId: input.actorId,
    actorRole: input.actorRole,
    eventType: input.eventType,
    entityType: "USER",
    entityId: input.entityId,
    details: auditDetails(input.details ?? {}),
  });
}
