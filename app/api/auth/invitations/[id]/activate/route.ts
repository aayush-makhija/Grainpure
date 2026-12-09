import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/src/db";
import { brokers, invitations, users, warehouseSupervisors } from "@/src/db/schema";
import { hashPassword } from "@/src/auth/password";
import {
  findInvitationByToken,
  validateInvitation,
} from "@/src/features/invitations/invitation-service";
import { apiError } from "@/src/lib/api-errors";

export async function POST(request: Request) {
  const parsed = z
    .object({
      token: z.string().min(20),
      name: z.string().trim().min(1).max(120),
      password: z.string().min(12).max(128),
    })
    .safeParse(await request.json());
  if (!parsed.success)
    return apiError(
      "VALIDATION_ERROR",
      "Activation details are invalid",
      z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    );

  const invitation = await findInvitationByToken(parsed.data.token);
  if (!invitation || !validateInvitation(invitation))
    return apiError("INVALID_STATE", "Invitation is expired, revoked, or already used");

  try {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, invitation.email))
      .limit(1);
    if (existing)
      return apiError("CONFLICT", "An account already exists for this invitation email");

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          name: parsed.data.name,
          email: invitation.email,
          passwordHash,
          role: invitation.role,
          active: true,
        })
        .returning();

      if (invitation.role === "BROKER") {
        await tx.insert(brokers).values({ userId: user.id, active: true });
      } else if (invitation.role === "WAREHOUSE_SUPERVISOR") {
        await tx.insert(warehouseSupervisors).values({ userId: user.id, active: true });
      }

      const [updatedInvitation] = await tx
        .update(invitations)
        .set({
          status: "USED",
          usedById: user.id,
          usedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(invitations.id, invitation.id),
            eq(invitations.status, "PENDING"),
            gt(invitations.expiresAt, new Date()),
          ),
        )
        .returning({ id: invitations.id });
      if (!updatedInvitation) throw new Error("Invitation is no longer available");

      return user;
    });

    return Response.json({ id: created.id, role: created.role }, { status: 201 });
  } catch (error) {
    console.error("Invitation activation failed", error);
    return apiError("VALIDATION_ERROR", "Activation could not be completed");
  }
}
