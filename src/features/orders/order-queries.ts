import { and, desc, eq, ilike, or, SQL } from "drizzle-orm";
import { db } from "@/src/db";
import { brokers, customers, orderItems, orders, products } from "@/src/db/schema";

export async function listBrokerOrdersForUser(
  userId: string,
  query?: { status?: string; search?: string },
) {
  const conditions: SQL[] = [eq(brokers.userId, userId), eq(brokers.active, true)];
  if (query?.status)
    conditions.push(eq(orders.status, query.status as (typeof orders.status.enumValues)[number]));
  if (query?.search) {
    conditions.push(
      or(
        ilike(orders.orderNumber, `%${query.search}%`),
        ilike(customers.name, `%${query.search}%`),
      )!,
    );
  }
  return db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      totalAmount: orders.totalAmount,
      customerName: customers.name,
      submittedAt: orders.submittedAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(brokers, eq(orders.brokerId, brokers.id))
    .leftJoin(customers, eq(customers.id, orders.customerId))
    .where(and(...conditions))
    .orderBy(desc(orders.createdAt));
}

export async function getBrokerOrderDetailForUser(orderId: string, userId: string) {
  const [orderRows, items] = await Promise.all([
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        reviewRevision: orders.reviewRevision,
        totalAmount: orders.totalAmount,
        rejectionReason: orders.rejectionReason,
        customerName: customers.name,
        customerId: orders.customerId,
        createdAt: orders.createdAt,
        submittedAt: orders.submittedAt,
      })
      .from(orders)
      .innerJoin(brokers, eq(orders.brokerId, brokers.id))
      .leftJoin(customers, eq(customers.id, orders.customerId))
      .where(and(eq(orders.id, orderId), eq(brokers.userId, userId), eq(brokers.active, true)))
      .limit(1),
    db
      .select({
        id: orderItems.id,
        productId: orderItems.productId,
        productName: products.name,
        quantity: orderItems.quantity,
        capturedUnitPrice: orderItems.capturedUnitPrice,
        capturedUnit: orderItems.capturedUnit,
        itemTotal: orderItems.itemTotal,
      })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(brokers, eq(orders.brokerId, brokers.id))
      .where(and(eq(orders.id, orderId), eq(brokers.userId, userId), eq(brokers.active, true))),
  ]);
  const [order] = orderRows;
  if (!order) return null;
  return { ...order, items };
}
