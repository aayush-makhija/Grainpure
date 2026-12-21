import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";
import { AppShell } from "@/app/components/layout/AppShell";
import { DispatchReversalForm } from "@/app/components/warehouse/DispatchReversalForm";
import { listWarehouseDispatches } from "@/src/features/dispatches/dispatch-service";

export default async function WarehouseDispatchesPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "WAREHOUSE_SUPERVISOR")
    redirect(session.user.role === "ADMIN" ? "/admin" : "/broker");
  const dispatches = await listWarehouseDispatches(session.user.id);

  return (
    <AppShell
      title="Dispatch history"
      homeHref="/warehouse"
      userName={session.user.name ?? "Supervisor"}
      navigation={[
        { href: "/warehouse", label: "Dashboard" },
        { href: "/warehouse/dispatches", label: "Dispatch history" },
      ]}
    >
      <section className="grid gap-4">
        <h2 className="text-2xl font-bold">Dispatch and reversal history</h2>
        {dispatches.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-[#65736b]">
            No dispatch records yet.
          </p>
        ) : (
          dispatches.map((dispatch) => (
            <article key={dispatch.id} className="rounded-2xl border border-[#dce5df] bg-white p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-bold">{dispatch.dispatchNumber}</p>
                  <p className="text-sm text-[#65736b]">
                    Order {dispatch.orderNumber ?? dispatch.orderId}
                  </p>
                </div>
                <span className="rounded-full bg-[#f2f6f3] px-3 py-1 text-xs font-bold">
                  {dispatch.kind}
                </span>
                {dispatch.reversalId && (
                  <span className="rounded-full bg-[#fff3d6] px-3 py-1 text-xs font-bold text-[#805716]">
                    Reversed
                  </span>
                )}
              </div>
              {dispatch.remarks && <p className="mt-3 text-sm">{dispatch.remarks}</p>}
              {dispatch.correctionReason && (
                <p className="mt-2 text-sm text-[#65736b]">Reason: {dispatch.correctionReason}</p>
              )}
              <p className="mt-2 text-xs text-[#65736b]">
                {dispatch.dispatchedAt.toLocaleString()}
              </p>
              {dispatch.kind === "DISPATCH" && !dispatch.reversalId && !dispatch.canReverse ? (
                <p className="mt-3 text-sm text-[#65736b]">
                  Only the supervisor who recorded this dispatch can reverse it.
                </p>
              ) : (
                <DispatchReversalForm
                  dispatchId={dispatch.id}
                  disabled={dispatch.kind !== "DISPATCH" || Boolean(dispatch.reversalId)}
                />
              )}
            </article>
          ))
        )}
      </section>
    </AppShell>
  );
}
