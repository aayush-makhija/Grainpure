import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getBrokerIdForUser } from "@/src/features/customers/customer-service";
import { appendOrderStatusHistory } from "@/src/features/orders/order-history";
import { cancelPendingOrder } from "@/src/features/orders/order-service";
import { recordOrderAudit } from "@/src/features/orders/audit";
import { db } from "@/src/db";
import { z } from "zod";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    const { id } = await context.params;
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const parsed = z
      .object({ reviewRevision: z.number().int().nonnegative() })
      .safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Order revision is required");
    const order = await db.transaction(async (tx) => {
      const cancelled = await cancelPendingOrder(id, brokerId, parsed.data.reviewRevision, tx);
      if (!cancelled) return null;

      await appendOrderStatusHistory(
        {
          orderId: id,
          previousStatus: "PENDING_APPROVAL",
          newStatus: "CANCELLED",
          actorId: identity.id,
          source: "BROKER_CANCEL",
        },
        tx,
      );
      await recordOrderAudit(
        {
          actorId: identity.id,
          actorRole: identity.role,
          eventType: "ORDER_CANCELLED",
          orderId: id,
        },
        tx,
      );
      return cancelled;
    });
    if (!order) return apiError("NOT_FOUND", "Order was not found");
    return Response.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message === "STALE_REVIEW")
      return apiError("CONFLICT", "Order changed; refresh before cancelling");
    if (error instanceof Error && error.message === "INVALID_STATE")
      return apiError("INVALID_STATE", "Only pending approval orders can be cancelled");
    return apiError("VALIDATION_ERROR", "Order could not be cancelled");
  }
}
