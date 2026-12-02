const requiredDatabaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;

export function requireTestDatabase() {
  if (!requiredDatabaseUrl)
    throw new Error("TEST_DATABASE_URL or DATABASE_URL is required for integration tests");
  return requiredDatabaseUrl;
}

export async function withDatabaseTransaction<T>(work: () => Promise<T>): Promise<T> {
  // Neon HTTP transactions require a transaction-aware client. Integration suites
  // should call this after selecting their configured test adapter.
  return work();
}
