import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/src/db";
import {
  dispatchItems,
  dispatches,
  orderItems,
  orderStatusHistory,
  orders,
  reversalReferences,
  warehouseSupervisors,
} from "@/src/db/schema";
import { recordDispatchAudit } from "./audit";
import { recalculatePendingQuantity } from "./dispatch-balances";

export async function reverseDispatch(input: {
  dispatchId: string;
  actorId: string;
  actorRole: "ADMIN" | "WAREHOUSE_SUPERVISOR";
  reason: string;
}) {
  const reason = input.reason.trim();
  if (reason.length < 3 || reason.length > 500) throw new Error("REVERSAL_REASON_INVALID");

  return db.transaction(async (tx) => {
    let actingSupervisorId: string | undefined;
    if (input.actorRole === "WAREHOUSE_SUPERVISOR") {
      const [supervisor] = await tx
        .select({ id: warehouseSupervisors.id })
        .from(warehouseSupervisors)
        .where(
          and(
            eq(warehouseSupervisors.userId, input.actorId),
            eq(warehouseSupervisors.active, true),
          ),
        )
        .limit(1);
      if (!supervisor) throw new Error("PERMISSION_DENIED");
      actingSupervisorId = supervisor.id;
    }

    // Read the parent key, then use the same order -> dispatch -> item lock order as dispatch writes.
    const [reference] = await tx
      .select({ orderId: dispatches.orderId })
      .from(dispatches)
      .where(eq(dispatches.id, input.dispatchId))
      .limit(1);
    if (!reference) return null;
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, reference.orderId))
      .limit(1)
      .for("update");
    if (!order) throw new Error("NOT_FOUND");
    if (order.status !== "APPROVED" && order.status !== "COMPLETED")
      throw new Error("INVALID_STATE");

    const [original] = await tx
      .select()
      .from(dispatches)
      .where(and(eq(dispatches.id, input.dispatchId), eq(dispatches.orderId, order.id)))
      .limit(1)
      .for("update");
    if (!original) return null;
    if (original.kind !== "DISPATCH") throw new Error("INVALID_STATE");
    if (actingSupervisorId && original.supervisorId !== actingSupervisorId)
      throw new Error("PERMISSION_DENIED");

    const [existing] = await tx
      .select({ id: reversalReferences.id })
      .from(reversalReferences)
      .where(eq(reversalReferences.reversedDispatchId, original.id))
      .limit(1);
    if (existing) throw new Error("ALREADY_REVERSED");

    const items = await tx
      .select()
      .from(dispatchItems)
      .where(eq(dispatchItems.dispatchId, original.id))
      .orderBy(dispatchItems.orderItemId)
      .for("update");
    if (items.length === 0) throw new Error("INVALID_STATE");

    const [reversal] = await tx
      .insert(dispatches)
      .values({
        dispatchNumber: `RV-${original.dispatchNumber}-${randomUUID().slice(0, 8).toUpperCase()}`,
        orderId: original.orderId,
        supervisorId: original.supervisorId,
        kind: "REVERSAL",
        remarks: reason,
        correctionReason: reason,
        correctedById: input.actorId,
      })
      .returning();

    await tx.insert(dispatchItems).values(
      items.map((item) => ({
        dispatchId: reversal.id,
        orderItemId: item.orderItemId,
        quantity: item.quantity,
      })),
    );
    await tx.insert(reversalReferences).values({
      dispatchId: reversal.id,
      reversedDispatchId: original.id,
      reason,
      createdById: input.actorId,
    });

    const lockedItems = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(orderItems.id)
      .for("update");
    const netReversed = new Map<string, number>();
    for (const item of items) {
      netReversed.set(
        item.orderItemId,
        (netReversed.get(item.orderItemId) ?? 0) + Number(item.quantity),
      );
    }
    for (const item of lockedItems) {
      const reversed = netReversed.get(item.id) ?? 0;
      const dispatched = Number(item.dispatchedQuantity) - reversed;
      if (dispatched < 0) throw new Error("DISPATCH_BALANCE_INVALID");
      if (reversed === 0) continue;
      const pending = recalculatePendingQuantity(item.quantity, dispatched);
      await tx
        .update(orderItems)
        .set({
          dispatchedQuantity: String(dispatched),
          pendingQuantity: pending,
          updatedAt: new Date(),
        })
        .where(eq(orderItems.id, item.id));
    }

    if (order.status === "COMPLETED") {
      const [updated] = await tx
        .update(orders)
        .set({ status: "APPROVED", updatedAt: new Date() })
        .where(and(eq(orders.id, order.id), eq(orders.status, "COMPLETED")))
        .returning({ id: orders.id });
      if (!updated) throw new Error("INVALID_STATE");
      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        previousStatus: "COMPLETED",
        newStatus: "APPROVED",
        actorId: input.actorId,
        source: "DISPATCH_REVERSAL",
        remarks: reason,
      });
    }

    await recordDispatchAudit(
      {
        actorId: input.actorId,
        actorRole: input.actorRole,
        eventType: "DISPATCH_REVERSED",
        dispatchId: original.id,
        orderId: original.orderId,
        details: { reversalId: reversal.id, reason },
      },
      tx,
    );
    return reversal;
  });
}
