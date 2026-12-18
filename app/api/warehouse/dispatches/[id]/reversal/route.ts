import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { reverseDispatch } from "@/src/features/dispatches/reversal-service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["WAREHOUSE_SUPERVISOR"]);
    const parsed = z
      .object({ reason: z.string().trim().min(3).max(500) })
      .safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", "A reversal reason is required");
    const { id } = await context.params;
    const reversal = await reverseDispatch({
      dispatchId: id,
      actorId: identity.id,
      actorRole: "WAREHOUSE_SUPERVISOR",
      reason: parsed.data.reason,
    });
    return reversal ? Response.json({ reversal }) : apiError("NOT_FOUND", "Dispatch was not found");
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PERMISSION_DENIED")
        return apiError("PERMISSION_DENIED", "This dispatch is outside your warehouse scope");
      if (error.message === "INVALID_STATE")
        return apiError("INVALID_STATE", "Only dispatch records can be reversed");
      if (error.message === "ALREADY_REVERSED")
        return apiError("CONFLICT", "This dispatch was already reversed");
      if (error.message === "REVERSAL_REASON_REQUIRED")
        return apiError("VALIDATION_ERROR", "A reversal reason is required");
      if (error.message === "REVERSAL_REASON_INVALID")
        return apiError(
          "VALIDATION_ERROR",
          "A reversal reason must be between 3 and 500 characters",
        );
    }
    return apiError("VALIDATION_ERROR", "Dispatch reversal could not be completed");
  }
}
