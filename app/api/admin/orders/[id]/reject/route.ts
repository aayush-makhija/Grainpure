import { z } from "zod";
import { rejectOrder } from "@/src/features/orders/review-service";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const parsed = z
      .object({
        reason: z.string().trim().min(1).max(1000),
        reviewRevision: z.number().int().nonnegative(),
      })
      .safeParse(await request.json());
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "A rejection reason is required",
        z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      );
    const { id } = await context.params;
    const order = await rejectOrder(
      id,
      identity.id,
      parsed.data.reason,
      parsed.data.reviewRevision,
    );
    return order ? Response.json({ order }) : apiError("NOT_FOUND", "Order was not found");
  } catch (error) {
    if (error instanceof Error && error.message === "STALE_REVIEW")
      return apiError(
        "CONFLICT",
        "This order changed after you opened it. Reload it before deciding.",
      );
    if (error instanceof Error && error.message === "INVALID_STATE")
      return apiError("INVALID_STATE", "Only pending orders can be rejected");
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
