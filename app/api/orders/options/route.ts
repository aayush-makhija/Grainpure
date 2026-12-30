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
    return Response.json({
      customers,
      products: products.map((product) => {
        const dailyPrices = prices.filter((price) => price.productId === product.id);
        const kgPrice = dailyPrices.find((price) => price.unit === "KG");
        const hasExplicitQuintal = dailyPrices.some((price) => price.unit === "QUINTAL");
        return {
          ...product,
          dailyPrices:
            kgPrice && !hasExplicitQuintal
              ? [
                  ...dailyPrices,
                  { unit: "QUINTAL", unitPrice: (Number(kgPrice.unitPrice) * 100).toFixed(2) },
                ]
              : dailyPrices,
        };
      }),
    });
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}
