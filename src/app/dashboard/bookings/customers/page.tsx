import { redirect } from "next/navigation";

/** La lista de clientes es una sola: vive en /dashboard/clients. */
export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  redirect(q ? `/dashboard/clients?q=${encodeURIComponent(q)}` : "/dashboard/clients");
}
