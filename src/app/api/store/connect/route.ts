import { NextResponse } from "next/server";
import { getCreatorContext } from "@/lib/auth";
import { connectOnboardingUrl } from "@/lib/connect";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Inicia (o retoma) el registro de la cuenta de cobros en Stripe. */
export async function GET(req: Request) {
  const from = new URL(req.url).searchParams.get("from") === "bookings" ? "bookings" : "store";
  const back = from === "bookings" ? "/dashboard/bookings/settings" : "/dashboard/store";
  const ctx = await getCreatorContext();
  if (!ctx) return NextResponse.redirect(appUrl("/login"), 303);
  try {
    return NextResponse.redirect(await connectOnboardingUrl(ctx.creator, ctx.user.email ?? null, from), 303);
  } catch (err) {
    console.error("[connect] No se pudo iniciar el registro", err);
    return NextResponse.redirect(appUrl(`${back}?connect=error`), 303);
  }
}
