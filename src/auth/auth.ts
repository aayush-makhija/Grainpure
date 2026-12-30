import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authenticateCredentials } from "./credentials";
import { refreshSessionToken } from "./session-state";

const credentialsSchema = z.object({ email: z.email(), password: z.string().min(12).max(128) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        return authenticateCredentials(parsed.data.email, parsed.data.password);
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      const accountId = user?.id ?? token.sub;
      if (!accountId) return { ...token, active: false };

      // Credentials authentication already returns the role. Avoid a second DB
      // lookup during sign-in; keep refresh checks for later session reads.
      if (user?.id && user.role && trigger !== "update") {
        return refreshSessionToken(
          { ...token, sub: user.id },
          { id: user.id, role: user.role },
          async (id) => ({ id, role: user.role!, active: true }),
        );
      }

      const { db } = await import("@/src/db");
      const { users } = await import("@/src/db/schema");
      const { eq } = await import("drizzle-orm");

      return refreshSessionToken(
        token,
        user?.id
          ? {
              id: user.id,
              role: user.role!,
            }
          : undefined,
        async (id) => {
          const [account] = await db
            .select({ id: users.id, role: users.role, active: users.active })
            .from(users)
            .where(eq(users.id, id))
            .limit(1);
          return account ?? null;
        },
      );
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role as "SYSTEM_ADMIN" | "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";
        session.user.active = token.active === true;
      }
      return session;
    },
  },
  pages: { signIn: "/" },
});
