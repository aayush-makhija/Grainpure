import { AppShell } from "@/app/components/layout/AppShell";
import { ActivationForm } from "@/app/components/invitations/ActivationForm";

export default async function ActivationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <AppShell title="Activate account">
      <section className="mx-auto max-w-lg rounded-2xl border border-[#b7773e]/15 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(92,54,28,0.35)]">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#147543]">Invitation</p>
        <h2 className="mt-1 text-xl font-bold">Set up your Grainpure account</h2>
        <ActivationForm initialToken={token ?? ""} />
      </section>
    </AppShell>
  );
}
