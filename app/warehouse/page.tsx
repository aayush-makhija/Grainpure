import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { getWarehouseDashboardData } from "@/src/features/dashboards/warehouse-dashboard";
import { OrderSearch } from "@/app/components/data/OrderSearch";

export default async function WarehousePage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "WAREHOUSE_SUPERVISOR")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/broker");
  const name = session.user.name ?? "Supervisor";
  const data = await getWarehouseDashboardData();
  return (
    <AppShell
      title="Warehouse dashboard"
      homeHref="/warehouse"
      userName={name}
      navigation={[{ href: "/warehouse", label: "Dashboard" }]}
    >
      <section className="grid gap-6">
        <div className="rounded-3xl bg-[#a86b38] p-6 text-white shadow-[0_20px_50px_-30px_rgba(168,107,56,0.75)] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">Hi, {name}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">Dispatch overview</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/75">
            Track approved and partially dispatched work from a focused warehouse workspace.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              ["Approved", "APPROVED"],
              ["Partial", "PARTIAL"],
              ["Pending", "PENDING"],
              ["Completed", "COMPLETED"],
            ] as const
          ).map(([label, status], index) => (
            <article
              key={label}
              className={`rounded-2xl border p-5 shadow-[0_14px_38px_-28px_rgba(92,54,28,0.55)] ${
                index === 0
                  ? "border-[#147543]/15 bg-white"
                  : index === 1
                    ? "border-[#d6a45d]/35 bg-[#d6a45d]/15"
                    : "border-[#bd2027]/15 bg-white"
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#81796d]">
                {label}
              </p>
              <p className="mt-3 text-3xl font-bold">{data.counts[status] ?? 0}</p>
              <p className="mt-1 text-sm text-[#81796d]">Orders</p>
            </article>
          ))}
        </div>
        <OrderSearch role="WAREHOUSE_SUPERVISOR" />
        <section className="rounded-2xl border border-[#dce5df] bg-white p-5">
          <h3 className="font-bold">Recent dispatches</h3>
          {data.recentDispatches.length ? (
            data.recentDispatches.map((item) => (
              <p key={item.id} className="mt-2 text-sm text-[#65736b]">
                {item.dispatchNumber} · {item.kind} · {item.dispatchedAt.toLocaleString()}
              </p>
            ))
          ) : (
            <p className="mt-2 text-sm text-[#65736b]">No dispatch activity yet.</p>
          )}
        </section>
      </section>
    </AppShell>
  );
}
