import { z } from "zod";
import { replaceApprovedOrder } from "@/src/features/orders/replacement-service";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";

const schema = z.object({
  reviewRevision: z.number().int().nonnegative(),
  idempotencyKey: z.uuid(),
  reason: z.string().trim().min(1).max(1000),
  items: z
    .array(
      z.object({
        orderItemId: z.uuid(),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "Replacement details are invalid",
        z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      );
    const { id } = await context.params;
    const replacement = await replaceApprovedOrder({
      orderId: id,
      actorId: identity.id,
      expectedRevision: parsed.data.reviewRevision,
      ...parsed.data,
    });
    return replacement
      ? Response.json({ replacement })
      : apiError("NOT_FOUND", "Order was not found");
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATE")
      return apiError("INVALID_STATE", "Only approved orders can be replaced");
    if (error instanceof Error && error.message === "STALE_REPLACEMENT")
      return apiError("CONFLICT", "Order changed; refresh before replacing it");
    if (error instanceof Error && error.message === "REPLACEMENT_IDEMPOTENCY_KEY_REUSED")
      return apiError("CONFLICT", "This replacement request key was already used");
    if (error instanceof Error && error.message.startsWith("REPLACEMENT_"))
      return apiError("VALIDATION_ERROR", error.message.replaceAll("_", " ").toLowerCase());
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
