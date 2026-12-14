import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import { structuredLog } from "@/src/lib/logger";

neonConfig.webSocketConstructor = ws;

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
  const sql = new Pool({ connectionString: databaseUrl() });
  sql.on("error", (error: Error) => {
    structuredLog("error", "database_pool_error", { message: error.message });
  });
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

export type DatabaseTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
