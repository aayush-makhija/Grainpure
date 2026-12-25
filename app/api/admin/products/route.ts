import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { createAdminProduct, listAdminProducts } from "@/src/features/products/product-service";
const unit = z.enum(["KG", "QUINTAL", "TONNE", "BAG", "PIECE"]);
export async function GET() { try { await requireSessionRole(["ADMIN"]); return Response.json({ products: await listAdminProducts() }); } catch { return apiError("PERMISSION_DENIED", "Admin access is required"); } }
export async function POST(request: Request) { try { await requireSessionRole(["ADMIN"]); const parsed = z.object({ name: z.string().trim().min(1).max(160), description: z.string().max(1000).optional(), unitPrice: z.string().regex(/^\d+(\.\d{1,2})?$/), unit }).safeParse(await request.json()); if (!parsed.success) return apiError("VALIDATION_ERROR", "Product details are invalid"); return Response.json({ product: await createAdminProduct(parsed.data) }, { status: 201 }); } catch { return apiError("VALIDATION_ERROR", "Product could not be created"); } }
