import { listAdminCustomers } from "@/src/features/customers/admin-customer-service";
export const dynamic = "force-dynamic";
export default async function AdminCustomersPage() { const customers = await listAdminCustomers(); return <main><h1>Customers</h1><p>Manage active customer records and broker ownership.</p><ul>{customers.map((customer) => <li key={customer.id}>{customer.name} — {customer.active ? "Active" : "Inactive"}</li>)}</ul></main>; }
