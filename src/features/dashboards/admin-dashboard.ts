import { desc, eq } from "drizzle-orm";
import { db } from "@/src/db";
import { dispatches, orders } from "@/src/db/schema";
import { getAdminDashboard } from "@/src/features/orders/order-queries";

export async function getAdminDashboardData() {
  const [base, recentDispatches] = await Promise.all([
    getAdminDashboard(),
    db
      .select({
        id: dispatches.id,
        dispatchNumber: dispatches.dispatchNumber,
        orderId: dispatches.orderId,
        kind: dispatches.kind,
        dispatchedAt: dispatches.dispatchedAt,
      })
      .from(dispatches)
      .orderBy(desc(dispatches.dispatchedAt))
      .limit(8),
  ]);
  return { ...base, recentDispatches };
}
