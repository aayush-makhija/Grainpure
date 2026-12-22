import { and, asc, eq } from "drizzle-orm";
import { db } from "@/src/db";
import {
  brokers,
  customers,
  orderItems,
  orderStatusHistory,
  orders,
  products,
  users,
} from "@/src/db/schema";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireSessionRole(["ADMIN"]);
    const { id } = await context.params;
    const [rows, items, history] = await Promise.all([
      db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          status: orders.status,
          totalAmount: orders.totalAmount,
          createdAt: orders.createdAt,
          submittedAt: orders.submittedAt,
          approvedAt: orders.approvedAt,
          rejectedAt: orders.rejectedAt,
          rejectionReason: orders.rejectionReason,
          brokerName: users.name,
          brokerId: brokers.id,
          customerName: customers.name,
        })
        .from(orders)
        .innerJoin(brokers, eq(orders.brokerId, brokers.id))
        .innerJoin(users, eq(brokers.userId, users.id))
        .innerJoin(customers, eq(orders.customerId, customers.id))
        .where(eq(orders.id, id))
        .limit(1),
      db
        .select({
          id: orderItems.id,
          productName: products.name,
          quantity: orderItems.quantity,
          capturedUnitPrice: orderItems.capturedUnitPrice,
          capturedUnit: orderItems.capturedUnit,
          itemTotal: orderItems.itemTotal,
          dispatchedQuantity: orderItems.dispatchedQuantity,
          pendingQuantity: orderItems.pendingQuantity,
        })
        .from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, id)),
      db
        .select({
          previousStatus: orderStatusHistory.previousStatus,
          newStatus: orderStatusHistory.newStatus,
          remarks: orderStatusHistory.remarks,
          createdAt: orderStatusHistory.createdAt,
          actorName: users.name,
        })
        .from(orderStatusHistory)
        .leftJoin(users, eq(orderStatusHistory.actorId, users.id))
        .where(eq(orderStatusHistory.orderId, id))
        .orderBy(asc(orderStatusHistory.createdAt)),
    ]);
    if (!rows[0]) return apiError("NOT_FOUND", "Order was not found");
    return Response.json({ order: { ...rows[0], items, history } });
  } catch {
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
