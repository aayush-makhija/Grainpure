import Link from "next/link";
import { and, count, eq, gt, inArray } from "drizzle-orm";
import { AppShell } from "@/app/components/layout/AppShell";
import { OrderSearch } from "@/app/components/data/OrderSearch";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { db } from "@/src/db";
import { invitations, orders, users } from "@/src/db/schema";
import { getAdminDashboardData } from "@/src/features/dashboards/admin-dashboard";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN")
    redirect("/" + (session.user.role === "BROKER" ? "broker" : "warehouse"));

  const [accountGroups, pendingInvitationRows, dashboard] = await Promise.all([
    db
      .select({ role: users.role, active: users.active, total: count() })
      .from(users)
      .where(inArray(users.role, ["BROKER", "WAREHOUSE_SUPERVISOR"]))
      .groupBy(users.role, users.active),
    db
      .select({ total: count() })
      .from(invitations)
      .where(and(eq(invitations.status, "PENDING"), gt(invitations.expiresAt, new Date()))),
    getAdminDashboardData(),
  ]);

  const activeAccounts = accountGroups
    .filter((group) => group.active)
    .reduce((sum, group) => sum + Number(group.total), 0);
  const activeBrokers = Number(
    accountGroups.find((group) => group.role === "BROKER" && group.active)?.total ?? 0,
  );
  const activeSupervisors = Number(
    accountGroups.find((group) => group.role === "WAREHOUSE_SUPERVISOR" && group.active)?.total ??
      0,
  );
  const activeInvitations = Number(pendingInvitationRows[0]?.total ?? 0);
  const ordersAwaitingReview = dashboard.counts.PENDING_APPROVAL ?? 0;
  const name = session.user.name ?? "Admin";

  const cards = [
    {
      label: "Active managed accounts",
      count: activeAccounts,
      detail: activeBrokers + " Brokers · " + activeSupervisors + " Warehouse Supervisors",
      action: "Manage accounts",
      href: "/admin/users#managed-accounts",
      accent: "bg-[#147543]",
    },
    {
      label: "Invitations awaiting activation",
      count: activeInvitations,
      detail:
        activeInvitations === 0
          ? "No valid invitations need a response."
          : "Valid invitation links waiting to be used.",
      action: "Review invitations",
      href: "/admin/users#invitations",
      accent: "bg-[#bd2027]",
    },
    {
      label: "Orders awaiting review",
      count: ordersAwaitingReview,
      detail:
        ordersAwaitingReview === 0
          ? "No submitted orders need your decision."
          : "Submitted by Brokers and waiting for your decision.",
      action: "Review orders",
      href: "/admin/orders?status=PENDING_APPROVAL",
      accent: "bg-[#a86b38]",
    },
  ];

  return (
    <AppShell
      title="Admin dashboard"
      homeHref="/admin"
      userName={name}
      navigation={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/orders", label: "Orders" },
        { href: "/admin/products", label: "Products & prices" },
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
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/85">
            See what needs attention and open the right workspace to take action.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-[#b7773e]/15 bg-white p-5 shadow-[0_14px_38px_-28px_rgba(92,54,28,0.55)] transition hover:-translate-y-1 hover:shadow-[0_18px_42px_-24px_rgba(92,54,28,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
            >
              <div className={`h-1.5 w-12 rounded-full ${card.accent}`} />
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-[#81796d]">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-[#28231f]">{card.count}</p>
              <p className="mt-1 min-h-10 text-sm text-[#81796d]">{card.detail}</p>
              <span className="mt-3 inline-block text-sm font-bold text-[#176b47] underline decoration-[#176b47]/30 underline-offset-4 group-hover:decoration-[#176b47]">
                {card.action} <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["DRAFT", "PENDING_APPROVAL", "APPROVED", "COMPLETED"].map((status) => (
            <article key={status} className="rounded-xl border border-[#dce5df] bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#65736b]">
                {status.replaceAll("_", " ")}
              </p>
              <p className="mt-2 text-2xl font-bold">{dashboard.counts[status] ?? 0}</p>
            </article>
          ))}
        </div>
        <OrderSearch role="ADMIN" />
        <section className="rounded-2xl border border-[#dce5df] bg-white p-5">
          <h3 className="font-bold">Recent dispatches</h3>
          {dashboard.recentDispatches.length ? (
            dashboard.recentDispatches.map((item) => (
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
