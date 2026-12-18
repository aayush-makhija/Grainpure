import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { listWarehouseDispatches } from "@/src/features/dispatches/dispatch-service";

export async function GET() {
  try {
    await requireSessionRole(["WAREHOUSE_SUPERVISOR"]);
  } catch {
    return apiError("PERMISSION_DENIED", "Warehouse access is required");
  }
  const dispatches = await listWarehouseDispatches();
  return Response.json({ dispatches });
}
