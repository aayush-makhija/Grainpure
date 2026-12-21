import { requireSessionRole } from "@/src/auth/guards";
import { searchOrders } from "@/src/features/orders/order-queries";
import { apiError } from "@/src/lib/api-errors";

export async function GET(request: Request) {
  try {
    const { identity } = await requireSessionRole(["ADMIN", "BROKER", "WAREHOUSE_SUPERVISOR"]);
    const params = new URL(request.url).searchParams;
    const date = (key: string) => {
      const raw = params.get(key);
      if (!raw) return undefined;
      const value = new Date(raw);
      return Number.isNaN(value.getTime()) ? undefined : value;
    };
    const result = await searchOrders({
      role: identity.role,
      userId: identity.id,
      search: params.get("search") ?? undefined,
      status: params.get("status") ?? undefined,
      from: date("from"),
      to: date("to"),
      sort: params.get("sort") ?? undefined,
      direction: params.get("direction") ?? undefined,
      offset: Number(params.get("offset") ?? 0),
      limit: Number(params.get("limit") ?? 20),
    });
    return Response.json(result);
  } catch {
    return apiError("PERMISSION_DENIED", "A signed-in account is required");
  }
}
