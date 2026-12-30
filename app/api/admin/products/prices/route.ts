import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { getPricesForDate, setDailyPrice } from "@/src/features/products/daily-price-service";
import { AuthorizationError } from "@/src/auth/authorization";
import { controlledUnitSchema } from "@/src/lib/validation";
export async function GET(request: Request) {
  try {
    await requireSessionRole(["ADMIN"]);
    const priceDate = new URL(request.url).searchParams.get("priceDate");
    const parsed = z.iso.date().safeParse(priceDate);
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Price date is invalid");
    return Response.json({
      prices: await getPricesForDate(new Date(`${parsed.data}T00:00:00.000Z`)),
    });
  } catch (error) {
    if (error instanceof AuthorizationError) return apiError("PERMISSION_DENIED", error.message);
    return apiError("INTERNAL_ERROR", "Daily prices could not be loaded");
  }
}
export async function POST(request: Request) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const parsed = z
      .object({
        productId: z.uuid(),
        priceDate: z.iso.date(),
        unit: controlledUnitSchema,
        unitPrice: z.string().regex(/^\d+(\.\d{1,2})?$/),
      })
      .safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Daily price is invalid");
    return Response.json(
      {
        price: await setDailyPrice({
          ...parsed.data,
          priceDate: new Date(parsed.data.priceDate),
          createdById: identity.id,
        }),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof AuthorizationError) return apiError("PERMISSION_DENIED", error.message);
    console.error("admin_daily_price_update_failed", error);
    return apiError("INTERNAL_ERROR", "Daily price could not be saved");
  }
}
