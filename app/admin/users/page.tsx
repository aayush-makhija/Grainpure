import { AppShell } from "@/app/components/layout/AppShell";
import { InvitationManager } from "@/app/components/invitations/InvitationManager";
import { UserManager } from "@/app/components/users/UserManager";
import { auth } from "@/src/auth/auth";
import { redirect } from "next/navigation";

export default async function AdminUsersPage() {
  const session = await auth();
  if (!session?.user?.active) redirect("/");
  if (session.user.role !== "ADMIN")
    redirect(`/${session.user.role === "BROKER" ? "broker" : "warehouse"}`);

  return (
    <AppShell
      title="Accounts and invitations"
      homeHref="/admin"
      userName={session.user.name ?? "Admin"}
      navigation={[
        { href: "/admin", label: "Dashboard" },
        { href: "/admin/users", label: "Accounts" },
      ]}
    >
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147543]">
          Administration
        </p>
        <h2 className="mt-1 text-3xl font-bold tracking-tight">Accounts and invitations</h2>
      </div>
      <div className="grid gap-8">
        <section id="managed-accounts" aria-label="Managed accounts" className="scroll-mt-32">
          <UserManager />
        </section>
        <section
          id="invitations"
          aria-label="Invitations"
          className="scroll-mt-32 border-t border-[#b7773e]/15 pt-8"
        >
          <InvitationManager />
        </section>
      </div>
    </AppShell>
  );
}
