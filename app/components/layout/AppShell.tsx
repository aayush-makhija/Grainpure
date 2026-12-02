import Image from "next/image";

export function AppShell({
  title,
  navigation = [],
  children,
}: {
  title: string;
  navigation?: Array<{ href: string; label: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Image src="/logo.jpg" alt="Grainpure" width={44} height={44} priority />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Grainpure
            </p>
            <h1 className="text-lg font-semibold">{title}</h1>
          </div>
        </div>
        {navigation.length > 0 && (
          <nav aria-label="Primary" className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6">
            <ul className="flex gap-5">
              {navigation.map((item) => (
                <li key={item.href}>
                  <a
                    className="block py-3 text-sm font-medium text-slate-700 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2"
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
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
