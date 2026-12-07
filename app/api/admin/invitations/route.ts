import { z } from "zod";
import { desc } from "drizzle-orm";
import { requireSessionRole } from "@/src/auth/guards";
import { apiError } from "@/src/lib/api-errors";
import { db } from "@/src/db";
import { invitations } from "@/src/db/schema";
import { createInvitation } from "@/src/features/invitations/invitation-service";
import { recordInvitationAudit } from "@/src/features/invitations/audit";

export async function GET() {
  try {
    await requireSessionRole(["ADMIN"]);
    const records = await db
      .select({
        id: invitations.id,
        email: invitations.email,
        role: invitations.role,
        status: invitations.status,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
      })
      .from(invitations)
      .orderBy(desc(invitations.createdAt));
    return Response.json({ invitations: records });
  } catch {
    return apiError("PERMISSION_DENIED", "Admin access is required");
  }
}

export async function POST(request: Request) {
  try {
    const { identity } = await requireSessionRole(["ADMIN"]);
    const body = await request.json();
    const parsed = z
      .object({
        email: z.email().trim().toLowerCase(),
        role: z.enum(["BROKER", "WAREHOUSE_SUPERVISOR"]),
      })
      .safeParse(body);
    if (!parsed.success)
      return apiError(
        "VALIDATION_ERROR",
        "Valid email and role are required",
        z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      );

    const { invitation, token } = await createInvitation({
      ...parsed.data,
      createdById: identity.id,
    });
    await recordInvitationAudit({
      actorId: identity.id,
      actorRole: identity.role,
      eventType: "INVITATION_CREATED",
      entityId: invitation.id,
      details: { email: parsed.data.email, role: parsed.data.role },
    });
    return Response.json(
      {
        id: invitation.id,
        expiresAt: invitation.expiresAt,
        activationToken: token,
        activationUrl: `${process.env.APP_URL ?? process.env.AUTH_URL ?? "http://localhost:3000"}/activate?token=${encodeURIComponent(token)}`,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "PERMISSION_DENIED")
      return apiError("PERMISSION_DENIED", "Admin access is required");
    return apiError("VALIDATION_ERROR", "Invitation could not be created");
  }
}
