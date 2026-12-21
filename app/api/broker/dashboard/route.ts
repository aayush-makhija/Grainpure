import { requireSessionRole } from "@/src/auth/guards";
import { getBrokerDashboardData } from "@/src/features/dashboards/broker-dashboard";
import { apiError } from "@/src/lib/api-errors";

export async function GET() {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    return Response.json(await getBrokerDashboardData(identity.id));
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}
