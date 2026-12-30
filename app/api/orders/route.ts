import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getActiveBrokerIdForCustomer } from "@/src/features/customers/customer-service";
import { createDraftOrder } from "@/src/features/orders/order-service";
import { listBrokerOrdersForUser } from "@/src/features/orders/order-queries";
import { recordOrderAudit } from "@/src/features/orders/audit";
import { db } from "@/src/db";
import { structuredLog } from "@/src/lib/logger";
import { controlledUnitSchema } from "@/src/lib/validation";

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
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError("VALIDATION_ERROR", "Request body must be valid JSON");
    }
    const parsed = z
      .object({
        customerId: z.uuid(),
        items: z
          .array(
            z.object({
              productId: z.uuid(),
              quantity: z.number().int().positive(),
              unit: controlledUnitSchema,
            }),
          )
          .min(1)
          .refine(
            (items) => new Set(items.map((item) => item.productId)).size === items.length,
            "Duplicate product lines are not allowed",
          ),
      })
      .safeParse(body);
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
        "Item quantities must be positive whole numbers",
        "Duplicate product lines are not allowed",
      ].includes(message)
    )
      return apiError("VALIDATION_ERROR", message);

    let rootError: unknown = error;
    for (let depth = 0; depth < 5 && rootError instanceof Error && rootError.cause; depth += 1) {
      rootError = rootError.cause;
    }
    const diagnostic = rootError instanceof Error ? rootError.message : "Unknown error";
    const safeDiagnostic = diagnostic
      .split(/\b(?:params|parameters):/i)[0]
      .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email]")
      .replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, "[id]")
      .replace(/'[^']*'/g, "'[redacted]'")
      .slice(0, 300);
    const databaseError = rootError as Error & { code?: unknown; constraint?: unknown };
    structuredLog("error", "order_creation_failed", {
      errorName: rootError instanceof Error ? rootError.name : "UnknownError",
      errorCode: typeof databaseError.code === "string" ? databaseError.code : undefined,
      constraint:
        typeof databaseError.constraint === "string" ? databaseError.constraint : undefined,
      diagnostic: safeDiagnostic,
    });
    return apiError("INTERNAL_ERROR", "Order could not be created. Please try again.");
  }
}
