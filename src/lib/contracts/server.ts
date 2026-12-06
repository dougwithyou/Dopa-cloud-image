import "server-only";
import type { ContractRow } from "@/types/database";
import { bookingsDb } from "@/lib/bookings/server";
import { allowedOnHost } from "@/lib/domains/request";

/** Contrato por su enlace público. Borradores y anulados no se muestran. */
export async function loadPublicContract(token: string): Promise<
  | { contract: ContractRow; studio: { id: string; business_name: string; timezone: string; provider_signer_name: string | null; provider_signature_url: string | null } ; customer: { name: string | null; email: string } | null }
  | { error: "not_found" | "void" }
> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return { error: "not_found" };
  const db = bookingsDb();
  const { data: contract } = await db.from("contracts").select("*").eq("public_token", token).maybeSingle();
  if (!contract || contract.status === "draft") return { error: "not_found" };
  if (contract.status === "void") return { error: "void" };
  const [{ data: studio }, { data: customer }] = await Promise.all([
    db.from("creators").select("id, business_name, timezone, provider_signer_name, provider_signature_url").eq("id", contract.creator_id).maybeSingle(),
    contract.customer_id
      ? db.from("customers").select("name, email").eq("id", contract.customer_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!studio || !(await allowedOnHost(studio.id))) return { error: "not_found" };
  return { contract, studio, customer };
}
