import { db, type DatabaseTransaction } from "@/src/db";
import { auditEvents } from "@/src/db/schema";
import { auditDetails } from "@/src/lib/audit-log";

export async function recordDispatchAudit(
  input: {
    actorId: string;
    actorRole: "ADMIN" | "WAREHOUSE_SUPERVISOR";
    eventType:
      "DISPATCH_CREATED" | "DISPATCH_COMPLETED" | "DISPATCH_CONFLICT" | "DISPATCH_REVERSED";
    dispatchId?: string;
    orderId: string;
    details?: Record<string, unknown>;
  },
  client: typeof db | DatabaseTransaction = db,
) {
  await client.insert(auditEvents).values({
    actorId: input.actorId,
    actorRole: input.actorRole,
    eventType: input.eventType,
    entityType: "DISPATCH",
    entityId: input.dispatchId,
    details: auditDetails({ orderId: input.orderId, ...input.details }),
  });
}
