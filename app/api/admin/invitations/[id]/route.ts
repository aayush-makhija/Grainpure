import { z } from "zod";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { revokeInvitation } from "@/src/features/invitations/invitation-service";
import { recordInvitationAudit } from "@/src/features/invitations/audit";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = z.object({ action: z.enum(["resend", "revoke"]) }).safeParse(body);
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "Choose resend or revoke",
        z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      );

    if (parsed.data.action === "revoke") {
      const invitation = await revokeInvitation(id);
      if (!invitation) return apiError("NOT_FOUND", "Invitation was not found");
      await recordInvitationAudit({
        actorId: identity.id,
        actorRole: identity.role,
        eventType: "INVITATION_REVOKED",
        entityId: id,
      });
      return Response.json({ status: invitation.status });
    }
    return apiError("INVALID_STATE", "Resend requires issuing a new activation link");
  } catch {
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}
