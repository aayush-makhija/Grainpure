import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { setUserActive } from "@/src/features/users/user-service";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const { id } = await context.params;
    const parsed = z.object({ active: z.boolean() }).safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Activation state is required");

    const user = await setUserActive(id, parsed.data.active, {
      actorId: identity.id,
      actorRole: identity.role,
    });
    if (!user) return apiError("NOT_FOUND", "Account was not found");
    return Response.json({ id: user.id, active: user.active });
  } catch (error) {
    console.error("Admin user activation/deactivation failed", error);
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
