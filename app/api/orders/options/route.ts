import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { listBrokerCustomersForUser } from "@/src/features/customers/customer-service";
import { getActiveProducts } from "@/src/features/products/product-selection";

export async function GET() {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const [customers, products] = await Promise.all([
      listBrokerCustomersForUser(identity.id),
      getActiveProducts(),
    ]);
    return Response.json({ customers, products });
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}
