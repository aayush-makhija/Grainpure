import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getActiveBrokerIdForCustomer } from "@/src/features/customers/customer-service";
import { createDraftOrder } from "@/src/features/orders/order-service";
import { listBrokerOrdersForUser } from "@/src/features/orders/order-queries";
import { recordOrderAudit } from "@/src/features/orders/audit";
import { db } from "@/src/db";

export async function GET(request: Request) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const url = new URL(request.url);
    return Response.json({
      orders: await listBrokerOrdersForUser(identity.id, {
        status: url.searchParams.get("status") ?? undefined,
        search: url.searchParams.get("search") ?? undefined,
      }),
    });
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}

export async function POST(request: Request) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const parsed = z
      .object({
        customerId: z.uuid(),
        items: z
          .array(z.object({ productId: z.uuid(), quantity: z.number().finite().positive() }))
          .min(1),
      })
      .safeParse(await request.json());
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "Order details are invalid",
        z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      );
    const brokerId = await getActiveBrokerIdForCustomer(parsed.data.customerId, identity.id);
    if (!brokerId) return apiError("NOT_FOUND", "Customer was not found");
    const order = await db.transaction(async (tx) => {
      const created = await createDraftOrder({
        brokerId,
        customerId: parsed.data.customerId,
        items: parsed.data.items,
        tx,
      });
      await recordOrderAudit(
        {
          actorId: identity.id,
          actorRole: identity.role,
          eventType: "ORDER_CREATED",
          orderId: created.id,
          details: { itemCount: parsed.data.items.length },
        },
        tx,
      );
      return created;
    });
    return Response.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Order could not be created";
    if (
      [
        "One or more products are inactive or unavailable",
        "Item quantities must be positive",
        "Item quantities must use at most three decimal places",
      ].includes(message)
    )
      return apiError("VALIDATION_ERROR", message);
    return apiError("VALIDATION_ERROR", "Order could not be created");
  }
}
