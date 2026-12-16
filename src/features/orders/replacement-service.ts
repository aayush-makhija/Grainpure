import { and, eq } from "drizzle-orm";
import { db, type DatabaseTransaction } from "@/src/db";
import { auditEvents, orderItems, orders, replacementRecords } from "@/src/db/schema";
import { auditDetails } from "@/src/lib/audit-log";

export type ReplacementItem = { orderItemId: string; quantity: number };

export function validateReplacementItems(
  original: Array<{ id: string; quantity: string; dispatchedQuantity: string }>,
  replacements: ReplacementItem[],
) {
  const byId = new Map(original.map((item) => [item.id, item]));
  if (
    replacements.length !== original.length ||
    new Set(replacements.map((item) => item.orderItemId)).size !== original.length
  ) {
    throw new Error("REPLACEMENT_ITEMS_INVALID");
  }
  for (const replacement of replacements) {
    const prior = byId.get(replacement.orderItemId);
    if (!Number.isSafeInteger(replacement.quantity) || replacement.quantity <= 0) {
      throw new Error("REPLACEMENT_QUANTITY_MUST_BE_WHOLE_POSITIVE");
    }
    if (!prior || replacement.quantity < Number(prior.dispatchedQuantity)) {
      throw new Error("REPLACEMENT_QUANTITY_BELOW_DISPATCHED");
    }
  }
}

export async function replaceApprovedOrder(
  input: {
    orderId: string;
    actorId: string;
    reason: string;
    items: ReplacementItem[];
  },
  client?: DatabaseTransaction,
) {
  if (!input.reason.trim()) throw new Error("REPLACEMENT_REASON_REQUIRED");
  const execute = async (tx: DatabaseTransaction) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1)
      .for("update");
    if (!order) return null;
    if (order.status !== "APPROVED") throw new Error("INVALID_STATE");
    const original = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .for("update");
    validateReplacementItems(original, input.items);
    const previousSnapshot = original.map((item) => ({
      orderItemId: item.id,
      productId: item.productId,
      quantity: item.quantity,
      dispatchedQuantity: item.dispatchedQuantity,
      pendingQuantity: item.pendingQuantity,
      capturedUnit: item.capturedUnit,
      capturedUnitPrice: item.capturedUnitPrice,
      itemTotal: item.itemTotal,
    }));
    const replacementSnapshot = original.map((item) => {
      const replacement = input.items.find((candidate) => candidate.orderItemId === item.id)!;
      const quantity = replacement.quantity.toFixed(0);
      return {
        ...previousSnapshot.find((snapshot) => snapshot.orderItemId === item.id)!,
        quantity,
        pendingQuantity: (replacement.quantity - Number(item.dispatchedQuantity)).toFixed(0),
        itemTotal: (replacement.quantity * Number(item.capturedUnitPrice)).toFixed(2),
      };
    });
    for (let index = 0; index < original.length; index += 1) {
      const item = original[index];
      const replacement = replacementSnapshot[index];
      await tx
        .update(orderItems)
        .set({
          quantity: replacement.quantity,
          pendingQuantity: replacement.pendingQuantity,
          itemTotal: replacement.itemTotal,
          updatedAt: new Date(),
        })
        .where(eq(orderItems.id, item.id));
    }
    const totalAmount = replacementSnapshot
      .reduce((sum, item) => sum + Number(item.itemTotal), 0)
      .toFixed(2);
    await tx
      .update(orders)
      .set({ totalAmount, updatedAt: new Date() })
      .where(and(eq(orders.id, order.id), eq(orders.status, "APPROVED")));
    const [record] = await tx
      .insert(replacementRecords)
      .values({
        orderId: order.id,
        actorId: input.actorId,
        reason: input.reason.trim(),
        previousSnapshot: JSON.stringify(previousSnapshot),
        replacementSnapshot: JSON.stringify(replacementSnapshot),
      })
      .returning();
    await tx.insert(auditEvents).values({
      actorId: input.actorId,
      actorRole: "ADMIN",
      eventType: "ORDER_REPLACED",
      entityType: "ORDER",
      entityId: order.id,
      details: auditDetails({ reason: input.reason.trim(), replacementRecordId: record.id }),
    });
    return record;
  };
  return client ? execute(client) : db.transaction(execute);
}
