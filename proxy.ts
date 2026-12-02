import { eq } from "drizzle-orm";
import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "./src/db";
import { users } from "./src/db/schema";

export async function proxy(request: NextRequest) {
  const configuredUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;
  const cookieProtocol = configuredUrl ? new URL(configuredUrl).protocol : request.nextUrl.protocol;

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: cookieProtocol === "https:",
  });

  if (!token?.active || !token.sub) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const [account] = await getDb()
    .select({ active: users.active, role: users.role })
    .from(users)
    .where(eq(users.id, token.sub))
    .limit(1);

  if (!account?.active) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const role = account.role;
  if (request.nextUrl.pathname.startsWith("/admin") && role !== "ADMIN") {
    return NextResponse.redirect(
      new URL(`/${role === "BROKER" ? "broker" : "warehouse"}`, request.url),
    );
  }
  if (request.nextUrl.pathname.startsWith("/broker") && role !== "BROKER") {
    return NextResponse.redirect(new URL(role === "ADMIN" ? "/admin" : "/warehouse", request.url));
  }
  if (request.nextUrl.pathname.startsWith("/warehouse") && role !== "WAREHOUSE_SUPERVISOR") {
    return NextResponse.redirect(new URL(role === "ADMIN" ? "/admin" : "/broker", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/broker/:path*", "/warehouse/:path*"],
};
