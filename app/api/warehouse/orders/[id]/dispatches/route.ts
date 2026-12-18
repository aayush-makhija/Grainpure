import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { structuredLog } from "@/src/lib/logger";
import {
  createDispatch,
  getWarehouseDispatchDetail,
} from "@/src/features/dispatches/dispatch-service";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireSessionRole(["WAREHOUSE_SUPERVISOR"]);
  } catch {
    return apiError("PERMISSION_DENIED", "Warehouse access is required");
  }
  const { id } = await context.params;
  const order = await getWarehouseDispatchDetail(id);
  return order ? Response.json({ order }) : apiError("NOT_FOUND", "Approved order was not found");
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["WAREHOUSE_SUPERVISOR"]);
    let requestBody: unknown;
    try {
      requestBody = await request.json();
    } catch {
      return apiError("VALIDATION_ERROR", "Request body must be valid JSON");
    }

    const parsed = z
      .object({
        remarks: z.string().trim().max(500).optional(),
        items: z
          .array(
            z.object({
              orderItemId: z.uuid(),
              quantity: z.number().int().positive(),
              unit: z.enum(["KG", "QUINTAL", "TONNE", "BAG", "PIECE"]),
            }),
          )
          .min(1),
      })
      .safeParse(requestBody);
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "Dispatch details are invalid",
        parsed.error.flatten().fieldErrors as Record<string, string[]>,
      );

    const { id } = await context.params;
    const dispatch = await createDispatch({
      orderId: id,
      actorId: identity.id,
      remarks: parsed.data.remarks,
      items: parsed.data.items,
    });
    return dispatch
      ? Response.json({ dispatch })
      : apiError("NOT_FOUND", "Approved order was not found");
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PERMISSION_DENIED")
        return apiError("PERMISSION_DENIED", "Warehouse access is required");
      if (error.message === "INVALID_STATE")
        return apiError("INVALID_STATE", "This order is not available for dispatch");
      if (error.message === "DISPATCH_OVER_BALANCE")
        return apiError("CONFLICT", "The dispatched quantity exceeds the latest pending balance");
      if (
        [
          "DISPATCH_QUANTITY_INVALID",
          "DISPATCH_UNIT_MISMATCH",
          "DUPLICATE_DISPATCH_ITEM",
          "DISPATCH_ITEMS_REQUIRED",
          "DISPATCH_BALANCE_INVALID",
        ].includes(error.message)
      ) {
        return apiError("VALIDATION_ERROR", "Dispatch quantities or units are invalid");
      }
      if (error.message === "NOT_FOUND")
        return apiError("NOT_FOUND", "A dispatch item was not found");
    }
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
    structuredLog("error", "dispatch_creation_failed", {
      errorName: rootError instanceof Error ? rootError.name : "UnknownError",
      errorCode: typeof databaseError.code === "string" ? databaseError.code : undefined,
      constraint:
        typeof databaseError.constraint === "string" ? databaseError.constraint : undefined,
      diagnostic: safeDiagnostic,
    });
    return apiError("INTERNAL_ERROR", "Dispatch could not be created. Please try again.");
  }
}
