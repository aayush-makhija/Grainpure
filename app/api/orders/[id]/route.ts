import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getBrokerIdForUser, getOwnedCustomer } from "@/src/features/customers/customer-service";
import { getOwnedOrder, updateDraftOrder } from "@/src/features/orders/order-service";
import { getBrokerOrderDetailForUser } from "@/src/features/orders/order-queries";
import { recordOrderAudit } from "@/src/features/orders/audit";
import { appendOrderStatusHistory } from "@/src/features/orders/order-history";
import { db } from "@/src/db";
import { controlledUnitSchema } from "@/src/lib/validation";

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
        customerId: z.uuid().optional(),
        items: z
          .array(
            z.object({
              productId: z.uuid(),
              quantity: z.number().int().positive(),
              unit: controlledUnitSchema.optional(),
              legacyUnitPrice: z.number().nonnegative().optional(),
            }),
          )
          .min(1)
          .refine(
            (items) => new Set(items.map((item) => item.productId)).size === items.length,
            "Duplicate product lines are not allowed",
          ),
      })
      .safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Order details are invalid");

    const existingOrder = await getOwnedOrder(id, brokerId);
    if (!existingOrder) return apiError("NOT_FOUND", "Order was not found");
    if (existingOrder.status === "APPROVED" || existingOrder.status === "COMPLETED") {
      return apiError("INVALID_STATE", "Approved order items are locked");
    }

    if (parsed.data.customerId && !(await getOwnedCustomer(parsed.data.customerId, brokerId))) {
      return apiError("NOT_FOUND", "Customer was not found");
    }

    const order = await db.transaction(async (tx) => {
      const updated = await updateDraftOrder(
        id,
        brokerId,
        parsed.data.customerId,
        parsed.data.items,
        tx,
      );
      if (!updated) return null;

      await recordOrderAudit(
        {
          actorId: identity.id,
          actorRole: identity.role,
          eventType: "ORDER_EDITED",
          orderId: updated.id,
          details: {
            status: updated.status,
            itemCount: parsed.data.items.length,
            items: parsed.data.items,
          },
        },
        tx,
      );

      await appendOrderStatusHistory(
        {
          orderId: updated.id,
          previousStatus: existingOrder.status,
          newStatus: updated.status,
          actorId: identity.id,
          source: "BROKER_EDIT",
          remarks: parsed.data.items
            .map((item) => `Product ${item.productId}: quantity ${item.quantity}`)
            .join("; "),
        },
        tx,
      );

      return updated;
    });
    if (!order) return apiError("NOT_FOUND", "Order was not found");

    const updatedOrder = await getBrokerOrderDetailForUser(id, identity.id);
    return Response.json({ order: updatedOrder });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATE")
      return apiError("INVALID_STATE", "This order can no longer be edited");
    if (error instanceof Error && error.message.includes("inactive or unavailable"))
      return apiError("VALIDATION_ERROR", error.message);
    if (error instanceof Error && error.message.includes("quantities"))
      return apiError("VALIDATION_ERROR", error.message);
    if (error instanceof Error && error.message.includes("Duplicate product lines"))
      return apiError("VALIDATION_ERROR", error.message);
    if (error instanceof Error && error.message.includes("whole numbers"))
      return apiError("VALIDATION_ERROR", error.message);
    return apiError("VALIDATION_ERROR", "Order could not be updated");
  }
}
