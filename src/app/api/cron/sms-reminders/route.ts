import { NextResponse, type NextRequest } from "next/server";
import { runSmsReminders } from "@/lib/sms/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Cron diario (vercel.json): recordatorios por SMS de la sesión (12–36 h
 * antes) y del pago de facturas por vencer. Apagado mientras no estén las
 * claves de Twilio. Vercel envía Authorization: Bearer <CRON_SECRET>.
 */
async function run(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    return NextResponse.json(await runSmsReminders());
  } catch (err) {
    console.error("[cron/sms-reminders]", err);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export const GET = run;
export const POST = run;
