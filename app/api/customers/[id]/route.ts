import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import {
  deactivateOwnedCustomer,
  getBrokerIdForUser,
  getOwnedCustomer,
  updateOwnedCustomer,
} from "@/src/features/customers/customer-service";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    const { id } = await context.params;
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const customer = await getOwnedCustomer(id, brokerId);
    return customer ? Response.json({ customer }) : apiError("NOT_FOUND", "Customer was not found");
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    const { id } = await context.params;
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const parsed = z
      .object({
        name: z.string().trim().min(1).max(160).optional(),
        email: z.email().trim().toLowerCase().optional(),
        phone: z.string().trim().max(40).optional(),
        billingAddress: z.string().optional(),
        deliveryAddress: z.string().optional(),
      })
      .safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Customer details are invalid");
    const customer = await updateOwnedCustomer(id, brokerId, parsed.data);
    return customer ? Response.json({ customer }) : apiError("NOT_FOUND", "Customer was not found");
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["BROKER"]);
    const brokerId = await getBrokerIdForUser(identity.id);
    const { id } = await context.params;
    if (!brokerId) return apiError("NOT_FOUND", "Broker profile was not found");
    const customer = await deactivateOwnedCustomer(id, brokerId);
    return customer ? Response.json({ customer }) : apiError("NOT_FOUND", "Customer was not found");
  } catch {
    return apiError("PERMISSION_DENIED", "Broker access is required");
  }
}
