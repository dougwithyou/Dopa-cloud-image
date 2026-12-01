import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";

// Lecturas del panel de Reservas con el cliente de la sesión (RLS: solo las
// filas del creador).

export type AgendaItem = {
  id: string;
  startTime: string | null;
  status: "pending" | "confirmed" | "cancelled";
  clientName: string | null;
  pageTitle: string | null;
  locationName: string | null;
};

/** Reservas activas con su horario, cliente, landing y locación. */
export async function loadAgenda(supabase: ServerSupabase, opts: { sinceIso?: string } = {}): Promise<AgendaItem[]> {
  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("id, status, slot_id, customer_id, landing_page_id, location_id, created_at")
    .in("status", ["pending", "confirmed"])
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  const rows = bookings ?? [];
  const ids = (key: "slot_id" | "customer_id" | "landing_page_id" | "location_id") =>
    [...new Set(rows.map((b) => b[key]).filter((v): v is string => Boolean(v)))];

  const [slots, customers, pages, locations] = await Promise.all([
    ids("slot_id").length ? supabase.from("availability_slots").select("id, start_time").in("id", ids("slot_id")) : null,
    ids("customer_id").length ? supabase.from("customers").select("id, name, email").in("id", ids("customer_id")) : null,
    ids("landing_page_id").length
      ? supabase.from("landing_pages").select("id, headline_es, headline_en, slug").in("id", ids("landing_page_id"))
      : null,
    ids("location_id").length ? supabase.from("locations").select("id, name").in("id", ids("location_id")) : null,
  ]);
  const slotById = new Map((slots?.data ?? []).map((s) => [s.id, s.start_time]));
  const customerById = new Map((customers?.data ?? []).map((c) => [c.id, c.name || c.email]));
  const pageById = new Map((pages?.data ?? []).map((p) => [p.id, p.headline_es || p.headline_en || p.slug]));
  const locationById = new Map((locations?.data ?? []).map((l) => [l.id, l.name]));

  return rows
    .map((b) => ({
      id: b.id,
      startTime: b.slot_id ? slotById.get(b.slot_id) ?? null : null,
      status: b.status,
      clientName: b.customer_id ? customerById.get(b.customer_id) ?? null : null,
      pageTitle: b.landing_page_id ? pageById.get(b.landing_page_id) ?? null : null,
      locationName: b.location_id ? locationById.get(b.location_id) ?? null : null,
    }))
    .filter((b) => !opts.sinceIso || !b.startTime || b.startTime >= opts.sinceIso)
    .sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? ""));
}
