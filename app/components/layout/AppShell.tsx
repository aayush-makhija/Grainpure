import Image from "next/image";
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
    <div className="min-h-screen bg-[#f6f1e7] text-[#28231f]">
      <header className="sticky top-0 z-40 border-b border-[#b7773e]/10 bg-[#fffdf8]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <a
            href={homeHref}
            aria-label="Return to dashboard"
            className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#147543]"
          >
            <Image
              className="rounded-xl border border-[#b7773e]/15 bg-white p-0.5 shadow-sm"
              src="/logo.jpg"
              alt="Grainpure"
              width={44}
              height={44}
              priority
            />
          </a>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#147543]">
              Grainpure
            </p>
            <h1 className="truncate text-lg font-bold tracking-tight text-[#28231f]">{title}</h1>
          </div>
          {userName && (
            <p className="hidden text-sm font-semibold text-[#665f55] sm:block">Hi, {userName}</p>
          )}
          <SignOutButton />
        </div>
        {navigation.length > 0 && (
          <nav aria-label="Primary" className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6">
            <ul className="flex gap-1">
              {navigation.map((item) => (
                <li key={item.href}>
                  <a
                    className="block rounded-t-lg px-3 py-3 text-sm font-semibold text-[#756e63] transition hover:bg-[#147543]/5 hover:text-[#147543] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#147543]"
                    href={item.href}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
