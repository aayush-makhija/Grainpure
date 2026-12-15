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
    const clauses = [];
    if (status && ["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED", "COMPLETED"].includes(status)) {
      clauses.push(eq(orders.status, status as (typeof orders.status.enumValues)[number]));
    }
    if (search) {
      clauses.push(or(ilike(orders.orderNumber, `%${search}%`), ilike(customers.name, `%${search}%`), ilike(users.name, `%${search}%`))!);
    }
    const rows = await db
      .select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status,
        totalAmount: orders.totalAmount, submittedAt: orders.submittedAt, createdAt: orders.createdAt,
        brokerName: users.name, customerName: customers.name })
      .from(orders)
      .innerJoin(brokers, eq(orders.brokerId, brokers.id))
      .innerJoin(users, eq(brokers.userId, users.id))
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(clauses.length ? and(...clauses) : undefined)
      .orderBy(desc(orders.submittedAt), desc(orders.createdAt))
      .limit(100);
    return Response.json({ orders: rows });
  } catch {
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
