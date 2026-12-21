import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getAdminDashboardData } from "@/src/features/dashboards/admin-dashboard";

export async function GET() {
  try {
    await requireSessionRole(["ADMIN"]);
    return Response.json(await getAdminDashboardData());
  } catch {
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
