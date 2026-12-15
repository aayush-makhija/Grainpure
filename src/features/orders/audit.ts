import { db, type DatabaseTransaction } from "@/src/db";
import { auditEvents } from "@/src/db/schema";
import { auditDetails } from "@/src/lib/audit-log";

export async function recordOrderAudit(
  input: {
    actorId: string;
    actorRole: string;
    eventType: "ORDER_CREATED" | "ORDER_EDITED" | "ORDER_SUBMITTED" | "ORDER_CANCELLED";
    orderId: string;
    details?: Record<string, unknown>;
  },
  client: typeof db | DatabaseTransaction = db,
) {
  await client.insert(auditEvents).values({
    actorId: input.actorId,
    actorRole: input.actorRole,
    eventType: input.eventType,
    entityType: "ORDER",
    entityId: input.orderId,
    details: auditDetails(input.details ?? {}),
  });
}
