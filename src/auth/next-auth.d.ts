import "next-auth";

declare module "next-auth" {
  interface User {
    role?: "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";
  }
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";
      active: boolean;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "ADMIN" | "BROKER" | "WAREHOUSE_SUPERVISOR";
    active?: boolean;
  }
}
