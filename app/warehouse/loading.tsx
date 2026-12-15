import { PageLoading } from "@/app/components/feedback/PageLoading";

export default function LoadingWarehouse() {
  return (
    <PageLoading
      title="Warehouse workspace"
      homeHref="/warehouse"
      navigation={[{ href: "/warehouse", label: "Dashboard" }]}
    />
  );
}
