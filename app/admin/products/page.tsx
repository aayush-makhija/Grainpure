import { AppShell } from "@/app/components/layout/AppShell";
import { AdminProductCatalogue } from "@/app/components/admin/AdminProductCatalogue";
import { auth } from "@/src/auth/auth";
import { listAdminProducts } from "@/src/features/products/product-service";
import { redirect } from "next/navigation";
import { getTodayPrices } from "@/src/features/products/daily-price-service";
export const dynamic = "force-dynamic";
export default async function AdminProductsPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN")
    redirect(session.user.role === "BROKER" ? "/broker" : "/warehouse");
  const [products, todayPrices] = await Promise.all([listAdminProducts(), getTodayPrices()]);
  const initialPrices = Object.fromEntries(
    products.map((product) => [
      product.id,
      Object.fromEntries(
        todayPrices
          .filter((price) => price.productId === product.id)
          .map((price) => [price.unit, price.unitPrice]),
      ),
    ]),
  );
  return (
    <AppShell
      title="Products & prices"
      homeHref="/admin"
      userName={session.user.name ?? "Admin"}
      navigation={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/orders", label: "Orders" },
        { href: "/admin/products", label: "Products & prices" },
        { href: "/admin/users", label: "Accounts & invitations" },
      ]}
    >
      <div className="grid gap-7">
        <header className="flex flex-col justify-between gap-4 border-b border-[#dce5df] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#176b47]">
              Catalogue management
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#1f2c25]">
              Products & daily prices
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#65736b]">
              Maintain the product catalogue and publish the prices Brokers can use each day.
            </p>
          </div>
          <div className="rounded-xl border border-[#dce5df] bg-white px-4 py-3 text-sm text-[#65736b] shadow-sm">
            <span className="font-bold text-[#1f2c25]">{products.length}</span> catalogue products
          </div>
        </header>
        <AdminProductCatalogue initialProducts={products} initialPrices={initialPrices} />
      </div>
    </AppShell>
  );
}
