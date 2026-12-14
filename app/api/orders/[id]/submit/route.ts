import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getBrokerIdForUser } from "@/src/features/customers/customer-service";
import { appendOrderStatusHistory } from "@/src/features/orders/order-history";
import { submitDraftOrder, getOwnedOrder } from "@/src/features/orders/order-service";
import { recordOrderAudit } from "@/src/features/orders/audit";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    const { id } = await context.params;
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const existing = await getOwnedOrder(id, brokerId);
    if (!existing) return apiError("NOT_FOUND", "Order was not found");
    const previousStatus = existing.status;
    const order = await submitDraftOrder(id, brokerId);
    if (!order) return apiError("NOT_FOUND", "Order was not found");
    await appendOrderStatusHistory({
      orderId: id,
      previousStatus: previousStatus === "REJECTED" ? "REJECTED" : "DRAFT",
      newStatus: "PENDING_APPROVAL",
      actorId: identity.id,
      source: "BROKER_SUBMIT",
    });
    await recordOrderAudit({
      actorId: identity.id,
      actorRole: identity.role,
      eventType: "ORDER_SUBMITTED",
      orderId: id,
      details: { orderNumber: order.orderNumber },
    });
    return Response.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATE")
      return apiError("INVALID_STATE", "Only draft or rejected orders can be submitted");
    return apiError("VALIDATION_ERROR", "Order could not be submitted");
  }
}
