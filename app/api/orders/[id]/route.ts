import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getBrokerIdForUser, getOwnedCustomer } from "@/src/features/customers/customer-service";
import { updateDraftOrder } from "@/src/features/orders/order-service";
import { getBrokerOrderDetailForUser } from "@/src/features/orders/order-queries";
import { recordOrderAudit } from "@/src/features/orders/audit";
import { appendOrderStatusHistory } from "@/src/features/orders/order-history";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const { id } = await context.params;
    const order = await getBrokerOrderDetailForUser(id, identity.id);
    return order ? Response.json({ order }) : apiError("NOT_FOUND", "Order was not found");
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    const { id } = await context.params;
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const parsed = z
      .object({
        customerId: z.uuid(),
        items: z.array(z.object({ productId: z.uuid(), quantity: z.number().positive() })).min(1),
      })
      .safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Order details are invalid");
    if (!(await getOwnedCustomer(parsed.data.customerId, brokerId)))
      return apiError("NOT_FOUND", "Customer was not found");
    const order = await updateDraftOrder(id, brokerId, parsed.data.customerId, parsed.data.items);
    if (!order) return apiError("NOT_FOUND", "Order was not found");
    await recordOrderAudit({
      actorId: identity.id,
      actorRole: identity.role,
      eventType: "ORDER_EDITED",
      orderId: order.id,
      details: { itemCount: parsed.data.items.length },
    });
    await appendOrderStatusHistory({
      orderId: id,
      previousStatus: order.status,
      newStatus: order.status,
      actorId: identity.id,
      source: "BROKER_EDIT",
      remarks: `${parsed.data.items.length} order items updated`,
    });
    return Response.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATE")
      return apiError("INVALID_STATE", "This order can no longer be edited");
    return apiError("VALIDATION_ERROR", "Order could not be updated");
  }
}
