import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { getBrokerDashboardData } from "@/src/features/dashboards/broker-dashboard";
import { OrderSearch } from "@/app/components/data/OrderSearch";

export default async function BrokerPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "BROKER")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/warehouse");
  const name = session.user.name ?? "Broker";
  const data = await getBrokerDashboardData(session.user.id!);
  return (
    <AppShell
      title="Broker dashboard"
      homeHref="/broker"
      userName={name}
      navigation={[
        { href: "/broker", label: "Dashboard" },
        { href: "/broker/customers", label: "Customers" },
        { href: "/broker/orders", label: "Orders" },
      ]}
    >
      <section className="grid gap-6">
        <div className="rounded-3xl border border-[#b7773e]/15 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(92,54,28,0.35)] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147543]">Hi, {name}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">Your order workspace</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#81796d]">
            Manage customers and follow the status of your submitted orders in one clear place.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Drafts", "DRAFT"],
            ["Submitted", "PENDING_APPROVAL"],
            ["Approved", "APPROVED"],
          ].map(([label, status], index) => (
            <article
              key={label}
              className={`rounded-2xl border p-5 shadow-[0_14px_38px_-28px_rgba(92,54,28,0.55)] ${
                index === 0
                  ? "border-[#b7773e]/20 bg-[#d6a45d]/15"
                  : index === 1
                    ? "border-[#bd2027]/15 bg-white"
                    : "border-[#147543]/15 bg-white"
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#81796d]">
                {label}
              </p>
              <p className="mt-3 text-3xl font-bold">{data.counts[status] ?? 0}</p>
              <p className="mt-1 text-sm text-[#81796d]">Current orders</p>
            </article>
          ))}
        </div>
        <OrderSearch role="BROKER" />
      </section>
    </AppShell>
  );
}
