import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/src/db";
import {
  dispatchItems,
  dispatches,
  brokers,
  customers,
  orderItems,
  orderStatusHistory,
  orders,
  products,
  reversalReferences,
  users,
  warehouseSupervisors,
} from "@/src/db/schema";
import type { OrderStatus } from "@/src/db/schema/orders";
import { recordDispatchAudit } from "./audit";
import { compareAndReservePending, isOrderFullyDispatched } from "./dispatch-balances";
import { createDispatchNumber } from "./dispatch-record";
import { validateDispatchItems } from "./dispatch-validation";

export async function getWarehouseDispatchDetail(orderId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), inArray(orders.status, ["APPROVED", "COMPLETED"])))
    .limit(1);
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return { ...order, items };
}

export async function createDispatch(input: {
  orderId: string;
  actorId: string;
  remarks?: string;
  items: Array<{ orderItemId: string; quantity: number; unit: string }>;
}) {
  if (input.items.length === 0) throw new Error("DISPATCH_ITEMS_REQUIRED");

  try {
    return await db.transaction(async (tx) => {
      // All dispatch and reversal writes lock the order first, serializing balance changes.
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, input.orderId))
        .limit(1)
        .for("update");
      if (!order) return null;
      if (order.status !== "APPROVED") {
        throw new Error(order.status === "COMPLETED" ? "DISPATCH_OVER_BALANCE" : "INVALID_STATE");
      }

      const [supervisor] = await tx
        .select()
        .from(warehouseSupervisors)
        .where(
          and(
            eq(warehouseSupervisors.userId, input.actorId),
            eq(warehouseSupervisors.active, true),
          ),
        )
        .limit(1);
      if (!supervisor) throw new Error("PERMISSION_DENIED");

      const itemIds = input.items.map((item) => item.orderItemId);
      const lockedItems = await tx
        .select()
        .from(orderItems)
        .where(and(eq(orderItems.orderId, input.orderId), inArray(orderItems.id, itemIds)))
        .orderBy(orderItems.id)
        .for("update");
      if (lockedItems.length !== itemIds.length) throw new Error("NOT_FOUND");
      const byId = new Map(lockedItems.map((item) => [item.id, item]));

      validateDispatchItems(
        input.items.map((item) => {
          const locked = byId.get(item.orderItemId);
          if (!locked) throw new Error("NOT_FOUND");
          return {
            ...item,
            capturedUnit: locked.capturedUnit,
            pendingQuantity: locked.pendingQuantity,
          };
        }),
      );

      const [dispatch] = await tx
        .insert(dispatches)
        .values({
          dispatchNumber: createDispatchNumber(),
          orderId: input.orderId,
          supervisorId: supervisor.id,
          kind: "DISPATCH",
          remarks: input.remarks?.trim() || null,
        })
        .returning();

      await tx.insert(dispatchItems).values(
        input.items.map((item) => ({
          dispatchId: dispatch.id,
          orderItemId: item.orderItemId,
          quantity: String(item.quantity),
        })),
      );

      for (const item of input.items) {
        const locked = byId.get(item.orderItemId)!;
        const pending = compareAndReservePending(locked.pendingQuantity, item.quantity);
        const dispatched = Number(locked.dispatchedQuantity) + item.quantity;
        if (!Number.isSafeInteger(dispatched) || dispatched > Number(locked.quantity)) {
          throw new Error("DISPATCH_OVER_BALANCE");
        }
        const [updated] = await tx
          .update(orderItems)
          .set({
            dispatchedQuantity: String(dispatched),
            pendingQuantity: pending,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(orderItems.id, item.orderItemId),
              eq(orderItems.pendingQuantity, locked.pendingQuantity),
            ),
          )
          .returning({ id: orderItems.id });
        if (!updated) throw new Error("DISPATCH_OVER_BALANCE");
      }

      const remaining = await tx
        .select({ pendingQuantity: orderItems.pendingQuantity })
        .from(orderItems)
        .where(eq(orderItems.orderId, input.orderId));
      const completed = isOrderFullyDispatched(remaining.map((item) => item.pendingQuantity));
      if (completed) {
        const [changedOrder] = await tx
          .update(orders)
          .set({ status: "COMPLETED", updatedAt: new Date() })
          .where(and(eq(orders.id, input.orderId), eq(orders.status, "APPROVED")))
          .returning({ id: orders.id });
        if (!changedOrder) throw new Error("INVALID_STATE");
        await tx.insert(orderStatusHistory).values({
          orderId: input.orderId,
          previousStatus: "APPROVED",
          newStatus: "COMPLETED",
          actorId: input.actorId,
          source: "WAREHOUSE_DISPATCH",
          remarks: "All order quantities have been dispatched",
        });
      }

      await recordDispatchAudit(
        {
          actorId: input.actorId,
          actorRole: "WAREHOUSE_SUPERVISOR",
          eventType: completed ? "DISPATCH_COMPLETED" : "DISPATCH_CREATED",
          dispatchId: dispatch.id,
          orderId: input.orderId,
          details: { itemCount: input.items.length, completed },
        },
        tx,
      );
      return dispatch;
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DISPATCH_OVER_BALANCE") {
      await recordDispatchAudit({
        actorId: input.actorId,
        actorRole: "WAREHOUSE_SUPERVISOR",
        eventType: "DISPATCH_CONFLICT",
        orderId: input.orderId,
        details: { reason: error.message },
      });
    }
    throw error;
  }
}

export async function listWarehouseDispatches(actorUserId: string) {
  return db
    .select({
      id: dispatches.id,
      dispatchNumber: dispatches.dispatchNumber,
      kind: dispatches.kind,
      dispatchedAt: dispatches.dispatchedAt,
      remarks: dispatches.remarks,
      correctionReason: dispatches.correctionReason,
      orderId: dispatches.orderId,
      orderNumber: orders.orderNumber,
      reversalId: reversalReferences.dispatchId,
      canReverse: eq(warehouseSupervisors.userId, actorUserId),
    })
    .from(dispatches)
    .innerJoin(orders, eq(dispatches.orderId, orders.id))
    .innerJoin(warehouseSupervisors, eq(dispatches.supervisorId, warehouseSupervisors.id))
    .leftJoin(reversalReferences, eq(reversalReferences.reversedDispatchId, dispatches.id))
    .orderBy(desc(dispatches.dispatchedAt));
}

export async function getWarehouseOrderDispatchHistory(orderId: string) {
  const [order] = await db
    .select({ id: orders.id, orderNumber: orders.orderNumber })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) return null;
  const records = await db
    .select({
      id: dispatches.id,
      dispatchNumber: dispatches.dispatchNumber,
      kind: dispatches.kind,
      dispatchedAt: dispatches.dispatchedAt,
      remarks: dispatches.remarks,
      correctionReason: dispatches.correctionReason,
      quantity: dispatchItems.quantity,
      orderItemId: dispatchItems.orderItemId,
      productName: products.name,
    })
    .from(dispatches)
    .leftJoin(dispatchItems, eq(dispatchItems.dispatchId, dispatches.id))
    .leftJoin(orderItems, eq(dispatchItems.orderItemId, orderItems.id))
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(dispatches.orderId, orderId))
    .orderBy(desc(dispatches.dispatchedAt));
  return { order, records };
}

export async function getWarehouseDashboard() {
  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      updatedAt: orders.updatedAt,
      customerName: customers.name,
      brokerName: users.name,
      itemId: orderItems.id,
      dispatchedQuantity: orderItems.dispatchedQuantity,
      pendingQuantity: orderItems.pendingQuantity,
    })
    .from(orders)
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .innerJoin(brokers, eq(orders.brokerId, brokers.id))
    .innerJoin(users, eq(brokers.userId, users.id))
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(inArray(orders.status, ["APPROVED", "COMPLETED"]))
    .orderBy(desc(orders.updatedAt));

  const byOrder = new Map<
    string,
    {
      id: string;
      orderNumber: string | null;
      status: OrderStatus;
      updatedAt: Date;
      customerName: string;
      brokerName: string;
      itemCount: number;
      dispatchedItemCount: number;
      pendingItemCount: number;
    }
  >();

  for (const row of rows) {
    let order = byOrder.get(row.id);
    if (!order) {
      order = {
        id: row.id,
        orderNumber: row.orderNumber,
        status: row.status,
        updatedAt: row.updatedAt,
        customerName: row.customerName,
        brokerName: row.brokerName,
        itemCount: 0,
        dispatchedItemCount: 0,
        pendingItemCount: 0,
      };
      byOrder.set(row.id, order);
    }
    if (row.itemId) {
      order.itemCount += 1;
      if (Number(row.dispatchedQuantity) > 0) order.dispatchedItemCount += 1;
      if (Number(row.pendingQuantity) > 0) order.pendingItemCount += 1;
    }
  }

  const ordersList = [...byOrder.values()];
  const approvedOrders = ordersList.filter((order) => order.status === "APPROVED");
  return {
    approvedCount: approvedOrders.filter((order) => order.dispatchedItemCount === 0).length,
    partialCount: approvedOrders.filter((order) => order.dispatchedItemCount > 0).length,
    completedCount: ordersList.filter((order) => order.status === "COMPLETED").length,
    workOrders: approvedOrders,
  };
}
