import { AppShell } from "@/app/components/layout/AppShell";

export function PageLoading({
  title,
  homeHref,
  navigation,
}: {
  title: string;
  homeHref: string;
  navigation: Array<{ href: string; label: string }>;
}) {
  return (
    <AppShell title={title} homeHref={homeHref} navigation={navigation}>
      <div role="status" aria-busy="true" aria-label={`Loading ${title.toLowerCase()}`}>
        <span className="sr-only">Loading {title.toLowerCase()}…</span>
        <div className="mb-6 space-y-3 border-b border-[#dce5df] pb-5">
          <div className="h-3 w-24 animate-pulse rounded bg-[#dfe8e2]" />
          <div className="h-8 w-56 max-w-full animate-pulse rounded bg-[#e5ece7]" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-md border border-[#e5ece7] bg-white"
            />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
