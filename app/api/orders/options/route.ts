import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { listBrokerCustomersForUser } from "@/src/features/customers/customer-service";
import { getActiveProducts } from "@/src/features/products/product-selection";
import { getTodayPrices } from "@/src/features/products/daily-price-service";

export async function GET() {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const [customers, products, prices] = await Promise.all([
      listBrokerCustomersForUser(identity.id),
      getActiveProducts(),
      getTodayPrices(),
    ]);
    return Response.json({ customers, products: products.map((product) => ({ ...product, dailyPrices: prices.filter((price) => price.productId === product.id) })) });
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}
