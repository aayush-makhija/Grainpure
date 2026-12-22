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
    <div className="app-shell min-h-screen text-[#1f2c25] lg:flex">
      <aside className="app-rail hidden w-64 shrink-0 flex-col border-r border-[#dce5df] bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-[#eef2ef] px-6 py-6">
          <Image
            className="rounded-xl border border-[#dce5df] p-0.5"
            src="/logo.jpg"
            alt="Grainpure"
            width={38}
            height={38}
            priority
          />
          <div>
            <p className="text-sm font-bold tracking-tight">Grainpure</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#65736b]">
              Operations
            </p>
          </div>
        </div>
        <div className="px-4 pt-7">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9aa69f]">
            Workspace
          </p>
          <nav aria-label="Primary" className="mt-3">
            <ul className="grid gap-1">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    className="rail-link flex items-center rounded-lg px-3 py-2.5 text-sm font-semibold text-[#65736b] transition hover:bg-[#f2f6f3] hover:text-[#176b47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
                    href={item.href}
                  >
                    <span
                      className="mr-3 h-1.5 w-1.5 rounded-full bg-current opacity-50"
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-auto border-t border-[#eef2ef] p-4">
          {userName && (
            <p className="mb-3 truncate px-3 text-xs font-medium text-[#65736b]">
              Signed in as <span className="font-bold text-[#1f2c25]">{userName}</span>
            </p>
          )}
          <SignOutButton />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="app-header sticky top-0 z-40 border-b border-[#dce5df]/80 bg-white/92 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
            <Link
              href={homeHref}
              aria-label="Return to dashboard"
              className="brand-mark shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
            >
              <Image
                className="rounded-xl border border-[#dce5df] bg-white p-0.5"
                src="/logo.jpg"
                alt="Grainpure"
                width={40}
                height={40}
                priority
              />
            </Link>
            <div className="min-w-0 flex-1 border-l border-[#dce5df] pl-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#65736b]">
                Workspace
              </p>
              <h1 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-[#1f2c25]">
                {title}
              </h1>
            </div>
            {userName && (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="h-2 w-2 rounded-full bg-[#176b47]" aria-hidden="true" />
                <p className="max-w-48 truncate text-sm font-medium text-[#65736b]">{userName}</p>
              </div>
            )}
            <SignOutButton />
          </div>
          {navigation.length > 0 && (
            <nav
              aria-label="Primary"
              className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6 lg:px-8"
            >
              <ul className="flex gap-1">
                {navigation.map((item) => (
                  <li key={item.href}>
                    <Link
                      className="nav-link block border-b-2 border-transparent px-3 py-3 text-[13px] font-semibold text-[#65736b] transition-colors hover:border-[#176b47]/40 hover:text-[#176b47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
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
        <header className="hidden border-b border-[#dce5df]/70 bg-white/70 lg:block">
          <div className="flex items-center justify-between px-10 py-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#65736b]">
                Grainpure workspace
              </p>
              <h1 className="mt-1 text-xl font-semibold tracking-[-0.025em]">{title}</h1>
            </div>
            {userName && <p className="text-sm font-medium text-[#65736b]">{userName}</p>}
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
