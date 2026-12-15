import { getI18n } from "@/i18n/server";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUploadContext } from "@/lib/upload-auth";
import { canUpload } from "@/lib/subscription";
import { limitMessage } from "@/lib/limits";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const COLUMNS = "id, title, type, status, created_at";

/** Proyectos del creador (más recientes primero), para elegir el projectId de una subida. */
export async function GET(req: NextRequest) {
  const a = (await getI18n()).t.api;
  const ctx = await getUploadContext(req);
  if (!ctx) return NextResponse.json({ error: a.notAuthenticated }, { status: 401 });

  const url = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 100));
  const q = url.searchParams.get("q")?.trim().replace(/[%_,()]/g, " ").slice(0, 100);

  let query = createAdminClient()
    .from("projects")
    .select(COLUMNS)
    .eq("creator_id", ctx.creator.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (q) query = query.ilike("title", `%${q}%`);

  const { data, error } = await query;
  if (error) {
    console.error("[projects] list", error);
    return NextResponse.json({ error: a.invalidRequest }, { status: 500 });
  }
  return NextResponse.json({ projects: data });
}

const Body = z.object({
  title: z.string().trim().min(1).max(160),
  type: z.enum(["photo_session", "monthly_content"]).default("monthly_content"),
});

/** Crea un proyecto sin cliente (se puede asignar después desde el panel). */
export async function POST(req: NextRequest) {
  const a = (await getI18n()).t.api;
  const ctx = await getUploadContext(req);
  if (!ctx) return NextResponse.json({ error: a.notAuthenticated }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: a.invalidRequest }, { status: 400 });

  if (!canUpload(ctx.creator)) {
    return NextResponse.json(
      { error: await limitMessage("subscription_inactive"), code: "subscription_inactive" },
      { status: 403 },
    );
  }

  const { data, error } = await createAdminClient()
    .from("projects")
    .insert({ creator_id: ctx.creator.id, title: parsed.data.title, type: parsed.data.type, client_id: null })
    .select(COLUMNS)
    .single();
  if (error || !data) {
    console.error("[projects] create", error);
    return NextResponse.json({ error: a.invalidRequest }, { status: 500 });
  }
  return NextResponse.json({ project: data }, { status: 201 });
}
