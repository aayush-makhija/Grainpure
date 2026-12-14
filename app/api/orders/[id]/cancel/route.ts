import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getBrokerIdForUser } from "@/src/features/customers/customer-service";
import { appendOrderStatusHistory } from "@/src/features/orders/order-history";
import { cancelPendingOrder } from "@/src/features/orders/order-service";
import { recordOrderAudit } from "@/src/features/orders/audit";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    const { id } = await context.params;
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const order = await cancelPendingOrder(id, brokerId);
    if (!order) return apiError("NOT_FOUND", "Order was not found");
    await appendOrderStatusHistory({
      orderId: id,
      previousStatus: "PENDING_APPROVAL",
      newStatus: "CANCELLED",
      actorId: identity.id,
      source: "BROKER_CANCEL",
    });
    await recordOrderAudit({
      actorId: identity.id,
      actorRole: identity.role,
      eventType: "ORDER_CANCELLED",
      orderId: id,
    });
    return Response.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATE")
      return apiError("INVALID_STATE", "Only pending approval orders can be cancelled");
    return apiError("VALIDATION_ERROR", "Order could not be cancelled");
  }
}
