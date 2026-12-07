import { and, eq, sql } from "drizzle-orm";
import { db } from "@/src/db";
import { brokers, users, warehouseSupervisors } from "@/src/db/schema";
import { hashPassword } from "@/src/auth/password";

export async function createRoleUser(input: {
  name: string;
  email: string;
  password: string;
  role: "BROKER" | "WAREHOUSE_SUPERVISOR";
}) {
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
    return user;
  });
}

export async function setUserActive(id: string, active: boolean) {
  const [user] = await db
    .update(users)
    .set({
      active,
      deactivatedAt: active ? null : new Date(),
      updatedAt: new Date(),
    })
    .where(eq(users.id, id))
    .returning();
  if (!user) return null;

  await db
    .update(brokers)
    .set({ active, deactivatedAt: active ? null : new Date(), updatedAt: new Date() })
    .where(eq(brokers.userId, id));
  await db
    .update(warehouseSupervisors)
    .set({ active, deactivatedAt: active ? null : new Date(), updatedAt: new Date() })
    .where(eq(warehouseSupervisors.userId, id));

  return user;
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
