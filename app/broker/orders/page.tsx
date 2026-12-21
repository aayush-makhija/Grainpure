import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { BrokerOrderList } from "@/app/components/orders/BrokerOrderList";
import { OrderSearch } from "@/app/components/data/OrderSearch";

export default async function BrokerOrdersPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "BROKER")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/warehouse");
  return (
    <AppShell
      title="Orders"
      homeHref="/broker"
      userName={session.user.name ?? "Broker"}
      navigation={[
        { href: "/broker", label: "Dashboard" },
        { href: "/broker/customers", label: "Customers" },
        { href: "/broker/orders", label: "Orders" },
      ]}
    >
      <div className="space-y-6">
        <OrderSearch role="BROKER" />
        <BrokerOrderList />
      </div>
    </AppShell>
  );
}
