import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const configuredUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;
  const cookieProtocol = configuredUrl ? new URL(configuredUrl).protocol : request.nextUrl.protocol;

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: cookieProtocol === "https:",
  });

  if (
    !token?.active ||
    !token.sub ||
    !["ADMIN", "BROKER", "WAREHOUSE_SUPERVISOR"].includes(String(token.role))
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const role = String(token.role);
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
