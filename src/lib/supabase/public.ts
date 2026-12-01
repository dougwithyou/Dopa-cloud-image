"use client";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Cliente anónimo del navegador. Solo sirve para lo que anon tiene permitido:
// la función public_slot_availability (todas las tablas están cerradas a anon).
let client: ReturnType<typeof createClient<Database>> | null = null;

export function publicSupabase() {
  client ??= createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
