import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/src/db";
import { brokers, users, warehouseSupervisors } from "@/src/db/schema";
import { hashPassword } from "@/src/auth/password";
import { LEGACY_MANAGED_USER_ROLES } from "@/src/auth/authorization";
import { recordUserAudit } from "./audit";

export async function createRoleUser(
  input: {
    name: string;
    email: string;
    password: string;
    role: "BROKER" | "WAREHOUSE_SUPERVISOR";
  },
  auditActor: { actorId: string; actorRole: string },
) {
  const email = input.email.trim().toLowerCase();
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, email), eq(users.active, true)))
    .limit(1);
  if (existing.length) throw new Error("An active account already uses this email");

  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        name: input.name.trim(),
        email,
        passwordHash: await hashPassword(input.password),
        role: input.role,
        active: true,
      })
      .returning();

    if (input.role === "BROKER") {
      await tx.insert(brokers).values({ userId: user.id, active: true });
    } else {
      await tx.insert(warehouseSupervisors).values({ userId: user.id, active: true });
    }

    await recordUserAudit(
      {
        actorId: auditActor.actorId,
        actorRole: auditActor.actorRole,
        eventType: "USER_CREATED",
        entityId: user.id,
        details: { role: user.role },
      },
      tx,
    );

    return user;
  });
}

export async function setUserActive(
  id: string,
  active: boolean,
  auditActor: { actorId: string; actorRole: string },
) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .update(users)
      .set({
        active,
        deactivatedAt: active ? null : new Date(),
        updatedAt: new Date(),
      })
      // This route predates System Admin and is only allowed to manage
      // operational Broker and Warehouse Supervisor accounts. Keep the role
      // predicate in the mutation itself so a stale listing or crafted ID
      // cannot change an Admin or System Admin account.
      .where(and(eq(users.id, id), inArray(users.role, LEGACY_MANAGED_USER_ROLES)))
      .returning();
    if (!user) return null;

    await tx
      .update(brokers)
      .set({ active, deactivatedAt: active ? null : new Date(), updatedAt: new Date() })
      .where(eq(brokers.userId, id));
    await tx
      .update(warehouseSupervisors)
      .set({ active, deactivatedAt: active ? null : new Date(), updatedAt: new Date() })
      .where(eq(warehouseSupervisors.userId, id));

    await recordUserAudit(
      {
        actorId: auditActor.actorId,
        actorRole: auditActor.actorRole,
        eventType: active ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        entityId: id,
      },
      tx,
    );

    return user;
  });
}

export async function listManagedUsers() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      createdAt: users.createdAt,
      deactivatedAt: users.deactivatedAt,
    })
    .from(users)
    .where(sql`${users.role} in ('BROKER', 'WAREHOUSE_SUPERVISOR')`)
    .orderBy(users.name);
}
