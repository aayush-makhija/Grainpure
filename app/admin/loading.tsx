import { PageLoading } from "@/app/components/feedback/PageLoading";

export default function LoadingAdmin() {
  return (
    <PageLoading
      title="Admin workspace"
      homeHref="/admin"
      navigation={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/users", label: "Accounts & invitations" },
      ]}
    />
  );
}
