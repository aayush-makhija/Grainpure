import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { createAdminCustomer, listAdminCustomers } from "@/src/features/customers/admin-customer-service";
export async function GET() { try { await requireSessionRole(["ADMIN"]); return Response.json({ customers: await listAdminCustomers() }); } catch { return apiError("PERMISSION_DENIED", "Admin access is required"); } }
export async function POST(request: Request) { try { await requireSessionRole(["ADMIN"]); const parsed = z.object({ brokerId: z.uuid(), name: z.string().trim().min(1).max(160), email: z.email().optional(), phone: z.string().max(40).optional(), billingAddress: z.string().max(500).optional(), deliveryAddress: z.string().max(500).optional(), isSelfCustomer: z.boolean().optional() }).safeParse(await request.json()); if (!parsed.success) return apiError("VALIDATION_ERROR", "Customer details are invalid"); return Response.json({ customer: await createAdminCustomer(parsed.data) }, { status: 201 }); } catch { return apiError("VALIDATION_ERROR", "Customer could not be created"); } }
