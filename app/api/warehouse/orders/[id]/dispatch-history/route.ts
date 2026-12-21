import { requireSessionRole } from "@/src/auth/guards";
import { getWarehouseOrderDispatchHistory } from "@/src/features/dispatches/dispatch-service";
import { apiError } from "@/src/lib/api-errors";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireSessionRole(["WAREHOUSE_SUPERVISOR"]);
  } catch {
    return apiError("PERMISSION_DENIED", "Warehouse access is required");
  }
  const { id } = await context.params;
  const history = await getWarehouseOrderDispatchHistory(id);
  return history ? Response.json(history) : apiError("NOT_FOUND", "Order was not found");
}
