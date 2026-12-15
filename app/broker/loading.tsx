import { PageLoading } from "@/app/components/feedback/PageLoading";

export default function LoadingBroker() {
  return (
    <PageLoading
      title="Broker workspace"
      homeHref="/broker"
      navigation={[
        { href: "/broker", label: "Dashboard" },
        { href: "/broker/customers", label: "Customers" },
        { href: "/broker/orders", label: "Orders" },
      ]}
    />
  );
}
