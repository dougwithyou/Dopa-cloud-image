"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { renderContractVariables } from "@/lib/contracts/template";
import { AiError } from "@/lib/landing/gemini";
import { aiConfigured } from "@/lib/landing/ai";
import { generateContractDraft, MAX_CONTRACT_PROMPT_LENGTH } from "@/lib/contracts/ai";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { consumeAiCredit, refundAiCredit, type AiCredits } from "@/lib/ai-credits";

// Contratos del panel de Reservas. Escriben con el cliente de la sesión: RLS
// limita al creador y los privilegios por columna impiden tocar la firma, el
// token o la IP (eso solo lo fija el servidor al firmar).

export type ContractState = { error?: string; message?: string; content?: string; credits?: AiCredits } | null;

async function ctxOrLogin() {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  return ctx;
}

const Id = z.uuid();

function refresh() {
  revalidatePath("/dashboard/bookings", "layout");
}

const ContractInput = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().max(60_000),
  bookingId: z.union([z.literal(""), Id]),
  customerId: z.union([z.literal(""), Id]),
});

export async function createContract(input: z.input<typeof ContractInput>): Promise<ContractState & { id?: string }> {
  const { supabase, creator } = await ctxOrLogin();
  const t = (await getI18n()).t;
  const parsed = ContractInput.safeParse(input);
  if (!parsed.success) return { error: t.errors.invalidData };
  const p = parsed.data;
  let customerId = p.customerId || null;
  if (p.bookingId && !customerId) {
    const { data: booking } = await supabase.from("bookings").select("customer_id").eq("id", p.bookingId).maybeSingle();
    customerId = booking?.customer_id ?? null;
  }
  const { data, error } = await supabase
    .from("contracts")
    .insert({
      creator_id: creator.id,
      title: p.title,
      content: p.content,
      booking_id: p.bookingId || null,
      customer_id: customerId,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !data) return { error: t.errors.couldNotSave };
  refresh();
  return { id: data.id };
}

export async function updateContract(id: string, input: { title: string; content: string }): Promise<ContractState> {
  const { supabase } = await ctxOrLogin();
  const t = (await getI18n()).t;
  const parsed = z.object({ title: z.string().trim().min(1).max(200), content: z.string().max(60_000) }).safeParse(input);
  if (!Id.safeParse(id).success || !parsed.success) return { error: t.errors.invalidData };
  const { data, error } = await supabase
    .from("contracts")
    .update(parsed.data)
    .eq("id", id)
    .in("status", ["draft", "sent"])
    .select("id");
  if (error || !data?.length) return { error: t.errors.couldNotSave };
  refresh();
  return { message: t.bookings.contracts.saved };
}

/**
 * Activa el enlace: resuelve las variables que ya se conocen (estudio, y de la
 * reserva: monto, fecha, sesión, locación) y pasa a "enviado".
 */
export async function sendContract(id: string, input: { title: string; content: string }): Promise<ContractState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = (await getI18n()).t;
  const { locale } = await getI18n();
  if (!Id.safeParse(id).success) return { error: t.errors.invalidData };
  const { data: contract } = await supabase.from("contracts").select("*").eq("id", id).maybeSingle();
  if (!contract || (contract.status !== "draft" && contract.status !== "sent")) return { error: t.errors.couldNotSave };

  let ctx: Parameters<typeof renderContractVariables>[1] = { studioName: creator.business_name, timeZone: creator.timezone, locale };
  if (contract.customer_id) {
    const { data: customer } = await supabase.from("customers").select("name, email").eq("id", contract.customer_id).maybeSingle();
    if (customer) ctx = { ...ctx, clientName: customer.name || customer.email };
  }
  if (contract.booking_id) {
    const { data: b } = await supabase
      .from("bookings")
      .select("amount_cents, currency, slot_id, location_id, landing_page_id")
      .eq("id", contract.booking_id)
      .maybeSingle();
    if (b) {
      const [{ data: slot }, { data: location }, { data: page }] = await Promise.all([
        b.slot_id ? supabase.from("availability_slots").select("start_time").eq("id", b.slot_id).maybeSingle() : Promise.resolve({ data: null }),
        b.location_id ? supabase.from("locations").select("name").eq("id", b.location_id).maybeSingle() : Promise.resolve({ data: null }),
        b.landing_page_id
          ? supabase.from("landing_pages").select("headline_es, headline_en, slug").eq("id", b.landing_page_id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      ctx = {
        ...ctx,
        amountCents: b.amount_cents,
        currency: b.currency,
        sessionDate: slot?.start_time ?? null,
        location: location?.name ?? null,
        sessionType: page ? ((locale === "es" ? page.headline_es : page.headline_en) || page.slug).replaceAll("**", "") : null,
      };
    }
  }
  const { error } = await supabase
    .from("contracts")
    .update({ title: input.title.trim() || contract.title, content: renderContractVariables(input.content, ctx), status: "sent" })
    .eq("id", id);
  if (error) return { error: t.errors.couldNotSave };
  refresh();
  return { message: t.bookings.contracts.saved };
}

export async function voidContract(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("contracts").update({ status: "void" }).eq("id", id.data).in("status", ["draft", "sent"]);
  refresh();
}

export async function deleteContract(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  // Un contrato firmado se conserva como prueba; solo se borran borradores.
  await supabase.from("contracts").delete().eq("id", id.data).eq("status", "draft");
  refresh();
  redirect("/dashboard/bookings/contracts");
}

/** Borrador con IA (Gemini gratis o Claude). */
export async function draftContractWithAi(prompt: string): Promise<ContractState> {
  const { creator } = await ctxOrLogin();
  const t = (await getI18n()).t;
  const a = t.bookings.editor.ai;
  if (!aiConfigured()) return { error: a.notConfigured };
  const text = z.string().trim().min(1).max(MAX_CONTRACT_PROMPT_LENGTH).safeParse(prompt);
  if (!text.success) return { error: t.errors.invalidData };
  // Un crédito por uso; se devuelve si la IA falla.
  const spend = await consumeAiCredit(creator, "contract_draft");
  if (!spend.ok) return { error: a.noCredits, credits: spend.credits };
  try {
    const content = await generateContractDraft({ prompt: text.data, studioName: creator.business_name });
    return { content, credits: spend.credits };
  } catch (err) {
    await refundAiCredit(spend.usageId);
    if (err instanceof AiError && err.code === "rate_limited") return { error: a.rateLimited };
    console.error("[contracts/ai]", err instanceof Error ? err.message : err);
    return { error: a.failed };
  }
}

/** Nombre e imagen de la firma del estudio (aparecen en el PDF). */
export async function saveProviderSignature(input: { name: string; signatureUrl: string | null }): Promise<ContractState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = (await getI18n()).t;
  const parsed = z
    .object({ name: z.string().trim().max(120), signatureUrl: z.url().max(1000).nullable() })
    .safeParse(input);
  if (!parsed.success) return { error: t.errors.invalidData };
  const url = parsed.data.signatureUrl;
  if (url && !isOwnMediaUrl(url, creator.id, process.env.NEXT_PUBLIC_SUPABASE_URL)) return { error: t.errors.invalidData };
  const { error } = await supabase
    .from("creators")
    .update({ provider_signer_name: parsed.data.name || null, provider_signature_url: parsed.data.signatureUrl })
    .eq("id", creator.id);
  if (error) return { error: t.errors.couldNotSave };
  refresh();
  return { message: t.bookings.contracts.saved };
}
