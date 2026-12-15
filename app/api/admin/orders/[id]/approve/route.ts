import { approveOrder } from "@/src/features/orders/review-service";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const { id } = await context.params;
    const order = await approveOrder(id, identity.id);
    return order ? Response.json({ order }) : apiError("NOT_FOUND", "Order was not found");
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATE") return apiError("INVALID_STATE", "Only pending orders can be approved");
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
