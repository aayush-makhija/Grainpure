import type { Role } from "@/src/auth/authorization";

export type TestSession = { id: string; role: Role; active: boolean; email: string };

export function roleSession(
  role: Role,
  id = crypto.randomUUID(),
  email = `${role.toLowerCase()}@example.test`,
): TestSession {
  return { id, role, active: true, email };
}
