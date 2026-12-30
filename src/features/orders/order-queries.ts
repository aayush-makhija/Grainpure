import { and, asc, desc, eq, gte, ilike, inArray, lte, or, SQL } from "drizzle-orm";
import { db } from "@/src/db";
import { brokers, customers, orderItems, orders, products, users } from "@/src/db/schema";
import { parsePagination, parseSort } from "@/src/lib/pagination";

export type OrderSearchQuery = {
  role: "SYSTEM_ADMIN" | "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";
  userId: string;
  search?: string;
  status?: string;
  from?: Date;
  to?: Date;
  sort?: string;
  direction?: string;
  offset?: number;
  limit?: number;
};

const sortKeys = [
  "createdAt",
  "submittedAt",
  "orderNumber",
  "status",
  "customer",
  "broker",
] as const;

export function getSearchStatusScope(role: OrderSearchQuery["role"]) {
  return role === "WAREHOUSE_SUPERVISOR" ? (["APPROVED", "COMPLETED"] as const) : undefined;
}

export async function searchOrders(query: OrderSearchQuery) {
  const conditions: SQL[] = [];
  if (query.role === "BROKER")
    conditions.push(eq(brokers.userId, query.userId), eq(brokers.active, true));
  const roleStatusScope = getSearchStatusScope(query.role);
  if (roleStatusScope) conditions.push(inArray(orders.status, [...roleStatusScope]));
  if (
    query.status &&
    orders.status.enumValues.includes(query.status as (typeof orders.status.enumValues)[number])
  )
    conditions.push(eq(orders.status, query.status as (typeof orders.status.enumValues)[number]));
  if (query.from) conditions.push(gte(orders.createdAt, query.from));
  if (query.to) conditions.push(lte(orders.createdAt, query.to));
  const term = query.search?.trim();
  if (term) {
    const matches = [
      ilike(orders.orderNumber, `%${term}%`),
      ilike(customers.name, `%${term}%`),
      ilike(products.name, `%${term}%`),
    ];
    if (query.role !== "BROKER") matches.push(ilike(users.name, `%${term}%`));
    conditions.push(or(...matches)!);
  }
  const sort = parseSort(query.sort ?? null, sortKeys, "createdAt");
  const direction = query.direction === "asc" ? "asc" : "desc";
  const orderBy =
    sort === "orderNumber"
      ? direction === "asc"
        ? asc(orders.orderNumber)
        : desc(orders.orderNumber)
      : sort === "status"
        ? direction === "asc"
          ? asc(orders.status)
          : desc(orders.status)
        : sort === "submittedAt"
          ? direction === "asc"
            ? asc(orders.submittedAt)
            : desc(orders.submittedAt)
          : sort === "customer"
            ? direction === "asc"
              ? asc(customers.name)
              : desc(customers.name)
            : sort === "broker"
              ? direction === "asc"
                ? asc(users.name)
                : desc(users.name)
              : direction === "asc"
                ? asc(orders.createdAt)
                : desc(orders.createdAt);
  const page = parsePagination(
    new URLSearchParams({ offset: String(query.offset ?? 0), limit: String(query.limit ?? 20) }),
  );
  const selected = {
    id: orders.id,
    orderNumber: orders.orderNumber,
    status: orders.status,
    totalAmount: orders.totalAmount,
    customerName: customers.name,
    createdAt: orders.createdAt,
    submittedAt: orders.submittedAt,
    ...(query.role === "BROKER" ? {} : { brokerName: users.name }),
  };
  const request = db
    .selectDistinct(selected)
    .from(orders)
    .innerJoin(brokers, eq(orders.brokerId, brokers.id))
    .innerJoin(users, eq(brokers.userId, users.id))
    .leftJoin(customers, eq(orders.customerId, customers.id))
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(orderBy, desc(orders.id))
    .limit(page.limit + 1)
    .offset(page.offset);
  const rows = await request;
  return { orders: rows.slice(0, page.limit), hasMore: rows.length > page.limit, ...page };
}

export async function getAdminDashboard() {
  const rows = await db.select({ status: orders.status }).from(orders);
  const counts = Object.fromEntries(
    orders.status.enumValues.map((status) => [status, 0]),
  ) as Record<string, number>;
  rows.forEach(({ status }) => {
    counts[status] += 1;
  });
  return { counts, recentOrders: await searchOrders({ role: "ADMIN", userId: "", limit: 8 }) };
}

export async function getBrokerDashboard(userId: string) {
  const rows = await db
    .select({ status: orders.status })
    .from(orders)
    .innerJoin(brokers, eq(orders.brokerId, brokers.id))
    .where(and(eq(brokers.userId, userId), eq(brokers.active, true)));
  const counts = Object.fromEntries(
    orders.status.enumValues.map((status) => [status, 0]),
  ) as Record<string, number>;
  rows.forEach(({ status }) => {
    counts[status] += 1;
  });
  return { counts, recentOrders: await searchOrders({ role: "BROKER", userId, limit: 8 }) };
}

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
