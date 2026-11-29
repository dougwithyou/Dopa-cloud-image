import { NextResponse } from "next/server";
import type { FlowResult } from "@/lib/bookings/checkout";

// Las rutas de Reservas responden con códigos de error estables
// ("slot_unavailable", "hold_expired", ...) que la interfaz traduce.

export function jsonError(status: number, error: string): NextResponse {
  return NextResponse.json({ error }, { status });
}

export function flowResponse(result: FlowResult): NextResponse {
  return result.ok ? NextResponse.json({ url: result.url }) : jsonError(result.status, result.error);
}

export async function readJson(req: Request): Promise<unknown> {
  return req.json().catch(() => null);
}
