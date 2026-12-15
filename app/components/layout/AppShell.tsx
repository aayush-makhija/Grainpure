import Image from "next/image";
import Link from "next/link";
import { SignOutButton } from "@/app/components/auth/SignOutButton";

export function AppShell({
  title,
  navigation = [],
  homeHref = "/",
  userName,
  children,
}: {
  title: string;
  navigation?: Array<{ href: string; label: string }>;
  homeHref?: string;
  userName?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f2f6f3] text-[#1f2c25]">
      <header className="sticky top-0 z-40 border-b border-[#dce5df] bg-white/95 shadow-[0_1px_0_rgba(31,44,37,0.02)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            href={homeHref}
            aria-label="Return to dashboard"
            className="shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
          >
            <Image
              className="rounded-lg border border-[#dce5df] bg-white p-0.5"
              src="/logo.jpg"
              alt="Grainpure"
              width={40}
              height={40}
              priority
            />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#176b47]">
              Grainpure
            </p>
            <h1 className="truncate text-lg font-bold text-[#1f2c25]">{title}</h1>
          </div>
          {userName && (
            <p className="hidden max-w-48 truncate text-sm font-medium text-[#65736b] sm:block">
              {userName}
            </p>
          )}
          <SignOutButton />
        </div>
        {navigation.length > 0 && (
          <nav aria-label="Primary" className="mx-auto max-w-6xl overflow-x-auto px-4 sm:px-6">
            <ul className="flex gap-2">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    className="block rounded-t-md border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-[#65736b] transition-colors hover:border-[#176b47]/40 hover:text-[#176b47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
                    href={item.href}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
