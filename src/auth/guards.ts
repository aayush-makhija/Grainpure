import { auth } from "./auth";
import type { Role } from "./authorization";
import { AuthorizationError, requireRole } from "./authorization";

export async function requireSessionRole(allowed: readonly Role[]) {
  const session = await auth();
  const identity = session?.user
    ? { id: session.user.id!, role: session.user.role as Role, active: session.user.active }
    : null;
  try {
    requireRole(identity, allowed);
  } catch (error) {
    if (error instanceof AuthorizationError) throw error;
    throw new AuthorizationError("PERMISSION_DENIED", "Authentication is required");
  }
  if (!identity) {
    throw new AuthorizationError("PERMISSION_DENIED", "Authentication is required");
  }
  return { session, identity };
}
