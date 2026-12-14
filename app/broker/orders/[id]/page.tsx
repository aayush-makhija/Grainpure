import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { BrokerOrderDetail } from "@/app/components/orders/BrokerOrderDetail";

export default async function BrokerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "BROKER")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/warehouse");
  const { id } = await params;
  return (
    <AppShell
      title="Order detail"
      homeHref="/broker"
      userName={session.user.name ?? "Broker"}
      navigation={[
        { href: "/broker", label: "Dashboard" },
        { href: "/broker/customers", label: "Customers" },
        { href: "/broker/orders", label: "Orders" },
      ]}
    >
      <BrokerOrderDetail orderId={id} />
    </AppShell>
  );
}
