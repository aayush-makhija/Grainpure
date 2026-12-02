import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

function databaseUrl() {
  const value = process.env.DATABASE_URL?.trim();
  if (!value) {
    throw new Error(
      "DATABASE_URL is required. Copy .env.example to .env.local and set a valid PostgreSQL/Neon connection string.",
    );
  }
  return value;
}

function createDb() {
  const sql = neon(databaseUrl());
  return drizzle(sql);
}

let instance: ReturnType<typeof createDb> | undefined;

export function getDb() {
  instance ??= createDb();
  return instance;
}

export const db = new Proxy({} as ReturnType<typeof createDb>, {
  get(_target, property) {
    const database = getDb();
    const value = Reflect.get(database, property);
    return typeof value === "function" ? value.bind(database) : value;
  },
});
