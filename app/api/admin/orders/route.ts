import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/src/db";
import { brokers, customers, orders, users } from "@/src/db/schema";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";

export async function GET(request: Request) {
  try {
    await requireSessionRole(["ADMIN"]);
    const query = new URL(request.url).searchParams;
    const search = query.get("search")?.trim();
    const status = query.get("status");
    const requestedLimit = Number(query.get("limit") ?? 100);
    const requestedOffset = Number(query.get("offset") ?? 0);
    const limit = Number.isSafeInteger(requestedLimit)
      ? Math.min(100, Math.max(1, requestedLimit))
      : 100;
    const offset = Number.isSafeInteger(requestedOffset) ? Math.max(0, requestedOffset) : 0;
    const clauses = [];
    if (
      status &&
      ["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED", "COMPLETED"].includes(
        status,
      )
    ) {
      clauses.push(eq(orders.status, status as (typeof orders.status.enumValues)[number]));
    }
    if (search) {
      clauses.push(
        or(
          ilike(orders.orderNumber, `%${search}%`),
          ilike(customers.name, `%${search}%`),
          ilike(users.name, `%${search}%`),
        )!,
      );
    }
    const rows = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        totalAmount: orders.totalAmount,
        submittedAt: orders.submittedAt,
        createdAt: orders.createdAt,
        brokerName: users.name,
        customerName: customers.name,
      })
      .from(orders)
      .innerJoin(brokers, eq(orders.brokerId, brokers.id))
      .innerJoin(users, eq(brokers.userId, users.id))
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(clauses.length ? and(...clauses) : undefined)
      .orderBy(desc(orders.submittedAt), desc(orders.createdAt), desc(orders.id))
      .limit(limit)
      .offset(offset);
    return Response.json({ orders: rows });
  } catch {
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
