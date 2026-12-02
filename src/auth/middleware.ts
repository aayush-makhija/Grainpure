import { NextRequest, NextResponse } from "next/server";
import { auth } from "./auth";

const protectedPrefixes = ["/admin", "/broker", "/warehouse"];

export async function middleware(request: NextRequest) {
  if (!protectedPrefixes.some((prefix) => request.nextUrl.pathname.startsWith(prefix))) {
    return NextResponse.next();
  }
  const session = await auth();
  if (!session?.user?.active) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  const role = session.user.role;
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

export const config = { matcher: ["/admin/:path*", "/broker/:path*", "/warehouse/:path*"] };
