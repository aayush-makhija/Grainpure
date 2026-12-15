import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import {
  createBrokerCustomer,
  getBrokerIdForUser,
  listBrokerCustomersForUser,
} from "@/src/features/customers/customer-service";

export async function GET() {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    return Response.json({ customers: await listBrokerCustomersForUser(identity.id) });
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}

export async function POST(request: Request) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const parsed = z
      .object({
        name: z.string().trim().min(1).max(160),
        email: z.email().trim().toLowerCase().optional(),
        phone: z.string().trim().max(40).optional(),
        billingAddress: z.string().trim().max(500).optional(),
        deliveryAddress: z.string().trim().max(500).optional(),
        isSelfCustomer: z.boolean().optional(),
      })
      .safeParse(await request.json());
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "Customer details are invalid",
        z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      );
    const customer = await createBrokerCustomer(brokerId, parsed.data);
    return Response.json({ customer }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("self-customer"))
      return apiError("CONFLICT", error.message);
    return apiError("VALIDATION_ERROR", "Customer could not be created");
  }
}
