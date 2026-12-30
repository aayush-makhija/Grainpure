export type SessionAccount = {
  id: string;
  role: "SYSTEM_ADMIN" | "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";
  active: boolean;
};

export type SessionToken = {
  sub?: string;
  role?: "SYSTEM_ADMIN" | "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";
  active?: boolean;
};

export async function refreshSessionToken(
  token: SessionToken,
  user: { id: string; role: "SYSTEM_ADMIN" | "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR" } | undefined,
  findAccount: (id: string) => Promise<SessionAccount | null>,
): Promise<SessionToken> {
  const accountId = user?.id ?? token.sub;
  if (!accountId) return { ...token, active: false };

  const account = await findAccount(accountId);
  if (!account || !account.active) return { ...token, sub: accountId, active: false };

  return {
    ...token,
    sub: account.id,
    role: account.role,
    active: true,
  };
}
