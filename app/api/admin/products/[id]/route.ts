import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { setAdminProductActive, updateAdminProduct } from "@/src/features/products/product-service";
const unit = z.enum(["KG", "QUINTAL", "TONNE", "BAG", "PIECE"]);
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { try { await requireSessionRole(["ADMIN"]); const id = (await params).id; const parsed = z.object({ name: z.string().trim().min(1).max(160).optional(), description: z.string().max(1000).optional(), unitPrice: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(), unit: unit.optional(), active: z.boolean().optional() }).safeParse(await request.json()); if (!parsed.success) return apiError("VALIDATION_ERROR", "Product details are invalid"); const { active, ...fields } = parsed.data; const product = active === undefined ? await updateAdminProduct(id, fields) : await setAdminProductActive(id, active); return product ? Response.json({ product }) : apiError("NOT_FOUND", "Product was not found"); } catch { return apiError("PERMISSION_DENIED", "Admin access is required"); } }
