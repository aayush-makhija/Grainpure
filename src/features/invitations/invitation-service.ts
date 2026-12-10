import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/src/db";
import { invitations } from "@/src/db/schema";

export type InvitationRecord = {
  status: "PENDING" | "USED" | "REVOKED" | "EXPIRED";
  expiresAt: Date;
};

export function getInvitationExpiry(issuedAt = new Date()) {
  return new Date(issuedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
}

export function validateInvitation(invitation: InvitationRecord, now = new Date()) {
  return invitation.status === "PENDING" && invitation.expiresAt.getTime() > now.getTime();
}

export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createInvitation(input: {
  email: string;
  role: "BROKER" | "WAREHOUSE_SUPERVISOR";
  createdById: string;
}) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const [invitation] = await db
    .insert(invitations)
    .values({
      email: input.email.trim().toLowerCase(),
      role: input.role,
      tokenHash: hashInvitationToken(token),
      status: "PENDING",
      expiresAt: getInvitationExpiry(now),
      createdById: input.createdById,
    })
    .returning();
  return { invitation, token };
}

export async function findInvitationByToken(token: string) {
  const [invitation] = await db
    .select()
    .from(invitations)
    .where(
      and(
        eq(invitations.tokenHash, hashInvitationToken(token)),
        gt(invitations.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return invitation ?? null;
}

export async function revokeInvitation(id: string) {
  const [invitation] = await db
    .update(invitations)
    .set({ status: "REVOKED", revokedAt: new Date(), updatedAt: new Date() })
    .where(eq(invitations.id, id))
    .returning();
  return invitation ?? null;
}
