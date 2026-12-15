import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { CustomerManager } from "@/app/components/customers/CustomerManager";

export default async function BrokerCustomersPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "BROKER")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/warehouse");
  return (
    <AppShell
      title="Customers"
      homeHref="/broker"
      userName={session.user.name ?? "Broker"}
      navigation={[
        { href: "/broker", label: "Dashboard" },
        { href: "/broker/customers", label: "Customers" },
        { href: "/broker/orders", label: "Orders" },
      ]}
    >
      <CustomerManager />
    </AppShell>
  );
}
