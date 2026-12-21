import { requireSessionRole } from "@/src/auth/guards";
import { getWarehouseDashboardData } from "@/src/features/dashboards/warehouse-dashboard";
import { apiError } from "@/src/lib/api-errors";

export async function GET() {
  try {
    await requireSessionRole(["WAREHOUSE_SUPERVISOR"]);
    return Response.json(await getWarehouseDashboardData());
  } catch {
    return apiError("PERMISSION_DENIED", "Warehouse access is required");
  }
}
