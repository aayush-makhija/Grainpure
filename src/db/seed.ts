import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { eq } from "drizzle-orm";

import { hashPassword } from "../auth/password";
import { db } from "./index";
import { brokers, customers, products, users, warehouseSupervisors } from "./schema";

async function seedUser(
  name: string,
  email: string,
  role: "SYSTEM_ADMIN" | "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR",
  password: string,
  resetExistingAccount: boolean,
) {
  const normalizedEmail = email.trim().toLowerCase();
  // System Admin is a singleton role. Resolve it by role first so changing
  // SEED_SYSTEM_ADMIN_EMAIL cannot provision a second account.
  const existing =
    role === "SYSTEM_ADMIN"
      ? await db.select().from(users).where(eq(users.role, role)).limit(1)
      : await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
  if (existing.length > 0) {
    if (!resetExistingAccount) return existing[0];

    const [updated] = await db
      .update(users)
      .set({
        name,
        email: normalizedEmail,
        role,
        passwordHash: await hashPassword(password),
        active: true,
        deactivatedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing[0].id))
      .returning();
    return updated;
  }
  const [created] = await db
    .insert(users)
    .values({
      name,
      email: normalizedEmail,
      role,
      passwordHash: await hashPassword(password),
      active: true,
    })
    .returning();
  return created;
}

async function seed() {
  const seedPasswords = {
    SYSTEM_ADMIN: process.env.SEED_SYSTEM_ADMIN_PASSWORD,
    ADMIN: process.env.SEED_ADMIN_PASSWORD,
    BROKER: process.env.SEED_BROKER_PASSWORD,
    SUPERVISOR: process.env.SEED_SUPERVISOR_PASSWORD,
  };

  const missingPasswords = Object.entries(seedPasswords)
    .filter(([role]) => role !== "SYSTEM_ADMIN")
    .filter(([, password]) => !password)
    .map(([role]) => `SEED_${role}_PASSWORD`);

  if (missingPasswords.length > 0) {
    throw new Error(`Missing required seed password variables: ${missingPasswords.join(", ")}`);
  }

  const adminPassword = seedPasswords.ADMIN!;
  const brokerPassword = seedPasswords.BROKER!;
  const supervisorPassword = seedPasswords.SUPERVISOR!;
  const resetExistingAccounts = process.env.SEED_RESET_ACCOUNTS === "true";

  if (seedPasswords.SYSTEM_ADMIN) {
    await seedUser(
      "System Admin",
      process.env.SEED_SYSTEM_ADMIN_EMAIL ?? "system-admin@grainpure.local",
      "SYSTEM_ADMIN",
      seedPasswords.SYSTEM_ADMIN,
      resetExistingAccounts,
    );
  }

  const admin = await seedUser(
    "Grainpure Admin",
    process.env.SEED_ADMIN_EMAIL ?? "admin@grainpure.local",
    "ADMIN",
    adminPassword,
    resetExistingAccounts,
  );
  const brokerUser = await seedUser(
    "Seed Broker",
    process.env.SEED_BROKER_EMAIL ?? "broker@grainpure.local",
    "BROKER",
    brokerPassword,
    resetExistingAccounts,
  );
  const supervisorUser = await seedUser(
    "Seed Supervisor",
    process.env.SEED_SUPERVISOR_EMAIL ?? "supervisor@grainpure.local",
    "WAREHOUSE_SUPERVISOR",
    supervisorPassword,
    resetExistingAccounts,
  );

  let broker = (
    await db.select().from(brokers).where(eq(brokers.userId, brokerUser.id)).limit(1)
  )[0];
  if (!broker) {
    [broker] = await db.insert(brokers).values({ userId: brokerUser.id, active: true }).returning();
  }

  const supervisor =
    (
      await db
        .select()
        .from(warehouseSupervisors)
        .where(eq(warehouseSupervisors.userId, supervisorUser.id))
        .limit(1)
    )[0] ??
    (
      await db
        .insert(warehouseSupervisors)
        .values({ userId: supervisorUser.id, active: true })
        .returning()
    )[0];

  const existingCustomer = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.brokerId, broker.id))
    .limit(1);
  if (existingCustomer.length === 0) {
    await db.insert(customers).values({
      brokerId: broker.id,
      name: "Seed Self Customer",
      isSelfCustomer: true,
      active: true,
    });
  }

  const existingProduct = await db.select({ id: products.id }).from(products).limit(1);
  if (existingProduct.length === 0) {
    await db.insert(products).values({
      name: "Premium Rice",
      description: "Seed catalogue item",
      unitPrice: "100.00",
      unit: "KG",
      active: true,
    });
  }

  const chanaDalProducts = [
    "Vishal Chana Dal Bold",
    "Vishal Chana Dal Medium",
    "Kanta Chana Dal Bold",
    "Kanta Chana Dal Medium",
    "Desi Chana Dal Bold",
    "Desi Chana Dal Medium",
  ].map((name) => ({ name }));
  for (const product of chanaDalProducts) {
    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.name, product.name))
      .limit(1);
    if (!existing) {
      await db.insert(products).values({
        ...product,
        description: "Sample Chana Dal catalogue item",
        unit: "KG",
        unitPrice: "0.00",
        active: true,
      });
    }
  }

  void supervisor;
  void admin;
  console.log("Database seed complete.");
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
