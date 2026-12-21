import { auth } from "@/src/auth/auth";
import { redirect, notFound } from "next/navigation";
import { AppShell } from "@/app/components/layout/AppShell";
import { getWarehouseOrderDispatchHistory } from "@/src/features/dispatches/dispatch-service";

export default async function WarehouseOrderHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "WAREHOUSE_SUPERVISOR")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/broker");
  const { id } = await params;
  const history = await getWarehouseOrderDispatchHistory(id);
  if (!history) notFound();

  return (
    <AppShell
      title="Order dispatch history"
      homeHref="/warehouse"
      userName={session.user.name ?? "Supervisor"}
      navigation={[
        { href: "/warehouse", label: "Dashboard" },
        { href: "/warehouse/dispatches", label: "Dispatch history" },
      ]}
    >
      <section className="grid gap-4">
        <h2 className="text-2xl font-bold">{history.order.orderNumber ?? "Order"}</h2>
        {history.records.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-[#65736b]">
            No dispatch history.
          </p>
        ) : (
          history.records.map((record) => (
            <article key={record.id} className="rounded-2xl border border-[#dce5df] bg-white p-5">
              <div className="flex justify-between gap-3">
                <p className="font-bold">{record.dispatchNumber}</p>
                <span className="text-xs font-bold">{record.kind}</span>
              </div>
              {record.remarks && <p className="mt-2 text-sm">{record.remarks}</p>}
              {record.correctionReason && (
                <p className="mt-2 text-sm text-[#65736b]">Reason: {record.correctionReason}</p>
              )}
              {record.quantity !== null && (
                <p className="mt-2 text-sm">
                  {record.productName ?? "Order item"}: {record.quantity}
                </p>
              )}
              <p className="mt-2 text-xs text-[#65736b]">{record.dispatchedAt.toLocaleString()}</p>
            </article>
          ))
        )}
      </section>
    </AppShell>
  );
}
