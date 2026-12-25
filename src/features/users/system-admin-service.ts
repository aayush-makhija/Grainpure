import { and, eq } from "drizzle-orm";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";
import { hashPassword } from "@/src/auth/password";
export async function getSystemAdminUsers() { return db.select({ id: users.id, name: users.name, email: users.email, active: users.active, createdAt: users.createdAt }).from(users).where(eq(users.role, "ADMIN")).orderBy(users.name); }
export async function createAdminAccount(input: { name: string; email: string; password: string }) { const [user] = await db.insert(users).values({ name: input.name.trim(), email: input.email.trim().toLowerCase(), passwordHash: await hashPassword(input.password), role: "ADMIN", active: true }).returning(); return user; }
export async function createSystemAdmin(input: { name: string; email: string; password: string }) { const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.role, "SYSTEM_ADMIN")).limit(1); if (existing) throw new Error("A system admin already exists"); const [user] = await db.insert(users).values({ name: input.name.trim(), email: input.email.trim().toLowerCase(), passwordHash: await hashPassword(input.password), role: "SYSTEM_ADMIN", active: true }).returning(); return user; }
export async function setAdminAccountActive(id: string, active: boolean) { const [user] = await db.update(users).set({ active, deactivatedAt: active ? null : new Date(), updatedAt: new Date() }).where(and(eq(users.id, id), eq(users.role, "ADMIN"))).returning(); return user ?? null; }
