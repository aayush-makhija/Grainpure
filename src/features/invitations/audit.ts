import { db } from "@/src/db";
import { auditEvents } from "@/src/db/schema";
import { auditDetails } from "@/src/lib/audit-log";

export async function recordInvitationAudit(input: {
  actorId: string;
  actorRole: string;
  eventType: string;
  entityId: string;
  details?: Record<string, unknown>;
}) {
  await db.insert(auditEvents).values({
    actorId: input.actorId,
    actorRole: input.actorRole,
    eventType: input.eventType,
    entityType: "INVITATION",
    entityId: input.entityId,
    details: auditDetails(input.details ?? {}),
  });
}
