import { AppShell } from "@/app/components/layout/AppShell";
import { ProductPricingManager } from "@/app/components/admin/ProductPricingManager";
import { auth } from "@/src/auth/auth";
import { listAdminProducts } from "@/src/features/products/product-service";
import { redirect } from "next/navigation";
import { getTodayPrices } from "@/src/features/products/daily-price-service";
export const dynamic = "force-dynamic";
export default async function AdminProductsPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN") redirect(session.user.role === "BROKER" ? "/broker" : "/warehouse");
  const [products, todayPrices] = await Promise.all([listAdminProducts(), getTodayPrices()]);
  const initialPrices = Object.fromEntries(products.map((product) => [product.id, Object.fromEntries(todayPrices.filter((price) => price.productId === product.id).map((price) => [price.unit, price.unitPrice]))]));
  return <AppShell title="Products & prices" homeHref="/admin" userName={session.user.name ?? "Admin"} navigation={[{ href: "/admin", label: "Overview" }, { href: "/admin/orders", label: "Orders" }, { href: "/admin/products", label: "Products & prices" }, { href: "/admin/users", label: "Accounts & invitations" }]}><div className="grid gap-7"><header className="flex flex-col justify-between gap-4 border-b border-[#dce5df] pb-6 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#176b47]">Catalogue management</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-[#1f2c25]">Products & daily prices</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#65736b]">Maintain the product catalogue and publish the prices Brokers can use each day.</p></div><div className="rounded-xl border border-[#dce5df] bg-white px-4 py-3 text-sm text-[#65736b] shadow-sm"><span className="font-bold text-[#1f2c25]">{products.length}</span> catalogue products</div></header><section className="overflow-hidden rounded-2xl border border-[#dce5df] bg-white shadow-sm"><div className="border-b border-[#e7ede9] px-5 py-4 sm:px-6"><h3 className="font-bold text-[#1f2c25]">Product catalogue</h3><p className="mt-1 text-sm text-[#65736b]">Products appear to Brokers when a price exists for their selected unit.</p></div><div className="divide-y divide-[#e7ede9]">{products.map((product) => <div key={product.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><p className="font-semibold text-[#1f2c25]">{product.name}</p><p className="mt-1 text-xs text-[#65736b]">Default unit: {product.unit}</p></div><span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${product.active ? "bg-[#e7f4ec] text-[#176b47]" : "bg-[#f5e8e8] text-[#a33a3a]"}`}>{product.active ? "Active" : "Inactive"}</span></div>)}</div></section><ProductPricingManager products={products} initialPrices={initialPrices} /></div></AppShell>;
}
