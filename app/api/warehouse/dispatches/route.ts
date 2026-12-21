import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { listWarehouseDispatches } from "@/src/features/dispatches/dispatch-service";

export async function GET() {
  let identity: Awaited<ReturnType<typeof requireSessionRole>>["identity"];
  try {
    ({ identity } = await requireSessionRole(["WAREHOUSE_SUPERVISOR"]));
  } catch {
    return apiError("PERMISSION_DENIED", "Warehouse access is required");
  }
  const dispatches = await listWarehouseDispatches(identity.id);
  return Response.json({ dispatches });
}
