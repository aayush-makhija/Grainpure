import { AdminCustomerManager } from "@/app/components/admin/AdminCustomerManager";
import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { listAdminCustomers } from "@/src/features/customers/admin-customer-service";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN") {
    redirect(session.user.role === "BROKER" ? "/broker" : "/warehouse");
  }

  const customers = await listAdminCustomers();

  return (
    <AppShell
      title="Customers"
      homeHref="/admin"
      userName={session.user.name ?? "Admin"}
      navigation={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/orders", label: "Orders" },
        { href: "/admin/customers", label: "Customers" },
        { href: "/admin/products", label: "Products & prices" },
        { href: "/admin/users", label: "Accounts & invitations" },
      ]}
    >
      <div className="grid gap-7">
        <header className="border-b border-[#dce5df] pb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#176b47]">
            Customer management
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#1f2c25]">
            Broker customers
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#65736b]">
            Update customer details and control whether records are available for new orders.
          </p>
        </header>
        <AdminCustomerManager initialCustomers={customers} />
      </div>
    </AppShell>
  );
}
