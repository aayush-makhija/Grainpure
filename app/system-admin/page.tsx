import { AppShell } from "@/app/components/layout/AppShell";
import { auth } from "@/src/auth/auth";
import { getSystemAdminUsers } from "@/src/features/users/system-admin-service";
import { redirect } from "next/navigation";
import { AdminAccountManager } from "@/app/components/system-admin/AdminAccountManager";
export const dynamic = "force-dynamic";
export default async function SystemAdminPage() { const session = await auth(); if (!session?.user?.active || session.user.role !== "SYSTEM_ADMIN") redirect("/"); const admins = await getSystemAdminUsers(); return <AppShell title="System Administration" homeHref="/system-admin" userName={session.user.name ?? "System Admin"} navigation={[{ href: "/system-admin", label: "Admin accounts" }]}><div className="grid gap-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#176b47]">System administration</p><h2 className="mt-2 text-3xl font-bold text-[#1f2c25]">Admin accounts</h2><p className="mt-2 text-sm text-[#65736b]">Create, activate, or deactivate operational Admin accounts.</p></header><AdminAccountManager initialAdmins={admins} /></div></AppShell>; }
