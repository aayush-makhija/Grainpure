import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getActiveProducts } from "@/src/features/products/product-selection";
import { getTodayPrices } from "@/src/features/products/daily-price-service";

export async function GET() {
  try {
    await requireSessionRole(["BROKER"]);
    const products = await getActiveProducts();
    const prices = await getTodayPrices();
    return Response.json({ products: products.map((product) => ({ ...product, dailyPrices: prices.filter((price) => price.productId === product.id) })) });
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}
