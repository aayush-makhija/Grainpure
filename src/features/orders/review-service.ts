import { and, eq } from "drizzle-orm";
import { db, type DatabaseTransaction } from "@/src/db";
import { auditEvents, orderItems, orders } from "@/src/db/schema";
import {
  assertOrderTransition,
  assertReviewRevision,
} from "@/src/features/orders/order-transitions";
import { recordOrderDecision } from "@/src/features/orders/status-history";
import { auditDetails } from "@/src/lib/audit-log";

async function decide(
  input: {
    orderId: string;
    actorId: string;
    expectedRevision: number;
    action: "APPROVED" | "REJECTED";
    reason?: string;
  },
  client: DatabaseTransaction,
) {
  const [order] = await client
    .select()
    .from(orders)
    .where(eq(orders.id, input.orderId))
    .limit(1)
    .for("update");
  if (!order) return null;
  assertReviewRevision(order.reviewRevision, input.expectedRevision);
  assertOrderTransition(order.status, input.action);
  if (input.action === "REJECTED" && !input.reason?.trim())
    throw new Error("REJECTION_REASON_REQUIRED");
  const now = new Date();
  const updated = await client
    .update(orders)
    .set({
      status: input.action,
      ...(input.action === "APPROVED"
        ? { approvedAt: now, approvalActorId: input.actorId }
        : {
            rejectedAt: now,
            rejectionActorId: input.actorId,
            rejectionReason: input.reason!.trim(),
          }),
      updatedAt: now,
    })
    .where(
      and(
        eq(orders.id, order.id),
        eq(orders.status, "PENDING_APPROVAL"),
        eq(orders.reviewRevision, input.expectedRevision),
      ),
    )
    .returning();
  if (!updated[0]) throw new Error("INVALID_STATE");

  await recordOrderDecision({
    orderId: order.id,
    previousStatus: order.status,
    newStatus: input.action,
    actorId: input.actorId,
    remarks: input.reason?.trim(),
    tx: client,
  });
  await client.insert(auditEvents).values({
    actorId: input.actorId,
    actorRole: "ADMIN",
    eventType: input.action === "APPROVED" ? "ORDER_APPROVED" : "ORDER_REJECTED",
    entityType: "ORDER",
    entityId: order.id,
    details: auditDetails(input.action === "REJECTED" ? { reason: input.reason!.trim() } : {}),
  });
  return updated[0];
}

export function approveOrder(
  orderId: string,
  actorId: string,
  expectedRevision: number,
  client?: DatabaseTransaction,
) {
  const input = { orderId, actorId, expectedRevision, action: "APPROVED" as const };
  return client ? decide(input, client) : db.transaction((tx) => decide(input, tx));
}

export function rejectOrder(
  orderId: string,
  actorId: string,
  reason: string,
  expectedRevision: number,
  client?: DatabaseTransaction,
) {
  const input = { orderId, actorId, expectedRevision, action: "REJECTED" as const, reason };
  return client ? decide(input, client) : db.transaction((tx) => decide(input, tx));
}

export async function getAdminOrderDetail(orderId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return { ...order, items };
}
