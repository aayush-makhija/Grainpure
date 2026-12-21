import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { getAdminDashboardData } from "@/src/features/dashboards/admin-dashboard";
import { OrderSearch } from "@/app/components/data/OrderSearch";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN")
    redirect(`/${session.user.role === "BROKER" ? "broker" : "warehouse"}`);

  const name = session.user.name ?? "Admin";
  const data = await getAdminDashboardData();
  return (
    <AppShell
      title="Admin dashboard"
      homeHref="/admin"
      userName={name}
      navigation={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/orders", label: "Order review" },
        { href: "/admin/users", label: "Accounts & invitations" },
      ]}
    >
      <section id="overview" className="grid gap-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#147543] p-6 text-white shadow-[0_22px_55px_-32px_rgba(20,117,67,0.95)] sm:p-8">
          <div className="pointer-events-none absolute -right-14 -top-20 h-48 w-48 rounded-full border-[30px] border-white/5" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Hi, {name}</p>
          <h2 className="mt-2 max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">
            Operations overview
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/78">
            Review accounts, invitations, approvals, and the complete operational workflow.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              label: "Accounts",
              detail: "Role-based access",
              accent: "bg-[#147543]",
            },
            {
              label: "Invitations",
              detail: "Onboarding status",
              accent: "bg-[#bd2027]",
            },
            { label: "Orders", detail: "Approval queue", accent: "bg-[#a86b38]" },
          ].map((item) => (
            <article
              key={item.label}
              className="group rounded-2xl border border-[#b7773e]/15 bg-white p-5 shadow-[0_14px_38px_-28px_rgba(92,54,28,0.55)] transition hover:-translate-y-1 hover:shadow-[0_18px_42px_-24px_rgba(92,54,28,0.45)]"
            >
              <div className={`h-1.5 w-12 rounded-full ${item.accent}`} />
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-[#81796d]">
                {item.label}
              </p>
              <p className="mt-2 text-xl font-bold text-[#28231f]">
                {item.label === "Orders" ? (data.counts.PENDING_APPROVAL ?? 0) : "Manage"}
              </p>
              <p className="mt-1 text-sm text-[#81796d]">{item.detail}</p>
            </article>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["DRAFT", "PENDING_APPROVAL", "APPROVED", "COMPLETED"].map((status) => (
            <article key={status} className="rounded-xl border border-[#dce5df] bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#65736b]">
                {status.replaceAll("_", " ")}
              </p>
              <p className="mt-2 text-2xl font-bold">{data.counts[status] ?? 0}</p>
            </article>
          ))}
        </div>
        <OrderSearch role="ADMIN" />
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
