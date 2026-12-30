export type Role = "SYSTEM_ADMIN" | "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";

export const LEGACY_MANAGED_USER_ROLES = ["BROKER", "WAREHOUSE_SUPERVISOR"] as const;

export function isLegacyManagedUserRole(
  role: Role,
): role is (typeof LEGACY_MANAGED_USER_ROLES)[number] {
  return (LEGACY_MANAGED_USER_ROLES as readonly Role[]).includes(role);
}

export type AuthIdentity = {
  id: string;
  role: Role;
  active: boolean;
};

export function requireRole(identity: AuthIdentity | null, allowed: readonly Role[]) {
  if (!identity?.active)
    throw new AuthorizationError("PERMISSION_DENIED", "Authentication is required");
  if (!allowed.includes(identity.role))
    throw new AuthorizationError("PERMISSION_DENIED", "This action is not permitted");
}

export function requireOwner(identity: AuthIdentity | null, ownerId: string) {
  requireRole(identity, ["ADMIN", "BROKER"]);
  if (identity?.role !== "ADMIN" && identity?.id !== ownerId) {
    throw new AuthorizationError("PERMISSION_DENIED", "This record is outside your account scope");
  }
}

export class AuthorizationError extends Error {
  constructor(
    public code: "PERMISSION_DENIED",
    message: string,
  ) {
    super(message);
  }
}
