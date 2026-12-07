import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { createRoleUser, listManagedUsers } from "@/src/features/users/user-service";
import { recordUserAudit } from "@/src/features/users/audit";

export async function GET() {
  try {
    await requireSessionRole(["ADMIN"]);
    return Response.json({ users: await listManagedUsers() });
  } catch {
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}

export async function POST(request: Request) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const parsed = z
      .object({
        name: z.string().trim().min(1).max(120),
        email: z.email().trim().toLowerCase(),
        password: z.string().min(12).max(128),
        role: z.enum(["BROKER", "WAREHOUSE_SUPERVISOR"]),
      })
      .safeParse(await request.json());
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "Account details are invalid",
        z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      );

    const user = await createRoleUser(parsed.data);
    await recordUserAudit({
      actorId: identity.id,
      actorRole: identity.role,
      eventType: "USER_CREATED",
      entityId: user.id,
      details: { role: user.role },
    });
    return Response.json({ id: user.id, email: user.email, role: user.role }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("already uses"))
      return apiError("CONFLICT", error.message);
    return apiError("VALIDATION_ERROR", "Account could not be created");
  }
}
