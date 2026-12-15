import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getActiveProducts } from "@/src/features/products/product-selection";

export async function GET() {
  try {
    await requireSessionRole(["BROKER"]);
    const products = await getActiveProducts();
    return Response.json({ products });
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}
