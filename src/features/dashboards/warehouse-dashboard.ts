import { desc, sql } from "drizzle-orm";
import { db } from "@/src/db";
import { dispatches, orderItems, orders } from "@/src/db/schema";

export async function getWarehouseDashboardData() {
  const [approved, completed, pending, partial] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(sql`${orders.status} = 'APPROVED'`),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(sql`${orders.status} = 'COMPLETED'`),
    db
      .select({ count: sql<number>`count(distinct ${orders.id})::int` })
      .from(orders)
      .innerJoin(orderItems, sql`${orderItems.orderId} = ${orders.id}`)
      .where(sql`${orders.status} = 'APPROVED' and ${orderItems.pendingQuantity} > 0`),
    db
      .select({ count: sql<number>`count(distinct ${orders.id})::int` })
      .from(orders)
      .innerJoin(orderItems, sql`${orderItems.orderId} = ${orders.id}`)
      .where(
        sql`${orders.status} = 'APPROVED' and ${orderItems.dispatchedQuantity} > 0 and ${orderItems.pendingQuantity} > 0`,
      ),
  ]);
  const counts = {
    APPROVED: approved[0]?.count ?? 0,
    PENDING: pending[0]?.count ?? 0,
    PARTIAL: partial[0]?.count ?? 0,
    COMPLETED: completed[0]?.count ?? 0,
  };
  const recentDispatches = await db
    .select({
      id: dispatches.id,
      dispatchNumber: dispatches.dispatchNumber,
      orderId: dispatches.orderId,
      kind: dispatches.kind,
      dispatchedAt: dispatches.dispatchedAt,
    })
    .from(dispatches)
    .orderBy(desc(dispatches.dispatchedAt))
    .limit(10);
  return { counts, recentDispatches };
}
