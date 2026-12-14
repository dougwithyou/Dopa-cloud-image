// Cálculos del panel de administrador de Hi Dopa Cloud. Funciones puras
// (sin importar nada del servidor) para poder probarlas con node --test.

export const ADMIN_STATUSES = ["trialing", "active", "past_due", "canceled", "incomplete"] as const;
export type AdminStatus = (typeof ADMIN_STATUSES)[number];
export const ADMIN_PLANS = ["free", "entry", "medium", "high"] as const;
export type AdminPlan = (typeof ADMIN_PLANS)[number];
export const REVENUE_SOURCES = ["subscriptions", "booking_fees", "store"] as const;
export type RevenueSource = (typeof REVENUE_SOURCES)[number];

export interface AdminCreatorInput {
  id: string;
  plan: AdminPlan;
  subscription_status: AdminStatus;
  created_at: string;
}

/** Venta cobrada por un fotógrafo a sus clientes (reservas, facturas, extras, tienda). */
export interface SaleInput {
  creatorId: string;
  cents: number;
  at: string;
}

/** Dinero que recibió Hi Dopa Cloud. */
export interface RevenueInput {
  creatorId: string | null;
  cents: number;
  at: string;
  source: RevenueSource;
}

export interface MonthRevenue {
  month: string;
  subscriptions: number;
  booking_fees: number;
  store: number;
  total: number;
}

export interface AdminStats {
  months: string[];
  creatorCount: number;
  newThisMonth: number;
  byStatus: Record<AdminStatus, number>;
  byPlan: Record<AdminPlan, Record<AdminStatus, number>>;
  signups: { month: string; count: number }[];
  revenueByMonth: MonthRevenue[];
  revenueThisMonth: number;
  revenue12m: number;
  revenueBySource12m: Record<RevenueSource, number>;
  salesThisMonth: number;
  sales12m: number;
  perCreator: Record<string, { sales12m: number; revenue12m: number }>;
}

/** "YYYY-MM" (UTC). */
export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

/** Los últimos `n` meses (UTC), del más viejo al actual. */
export function lastMonths(now: Date, n = 12): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

function zeroStatuses(): Record<AdminStatus, number> {
  return { trialing: 0, active: 0, past_due: 0, canceled: 0, incomplete: 0 };
}

export function buildAdminStats(input: {
  creators: AdminCreatorInput[];
  sales: SaleInput[];
  revenue: RevenueInput[];
  now: Date;
}): AdminStats {
  const months = lastMonths(input.now);
  const current = months[months.length - 1];
  const inWindow = new Set(months);

  const byStatus = zeroStatuses();
  const byPlan = { free: zeroStatuses(), entry: zeroStatuses(), medium: zeroStatuses(), high: zeroStatuses() };
  const signupCount = new Map(months.map((m) => [m, 0]));
  const perCreator: AdminStats["perCreator"] = {};
  for (const c of input.creators) {
    byStatus[c.subscription_status]++;
    byPlan[c.plan][c.subscription_status]++;
    const m = monthOf(c.created_at);
    if (signupCount.has(m)) signupCount.set(m, signupCount.get(m)! + 1);
    perCreator[c.id] = { sales12m: 0, revenue12m: 0 };
  }

  const revenueRows = new Map<string, MonthRevenue>(
    months.map((m) => [m, { month: m, subscriptions: 0, booking_fees: 0, store: 0, total: 0 }]),
  );
  const revenueBySource12m: Record<RevenueSource, number> = { subscriptions: 0, booking_fees: 0, store: 0 };
  let revenue12m = 0;
  for (const r of input.revenue) {
    const row = revenueRows.get(monthOf(r.at));
    if (!row || r.cents === 0) continue;
    row[r.source] += r.cents;
    row.total += r.cents;
    revenueBySource12m[r.source] += r.cents;
    revenue12m += r.cents;
    if (r.creatorId && perCreator[r.creatorId]) perCreator[r.creatorId].revenue12m += r.cents;
  }

  let sales12m = 0;
  let salesThisMonth = 0;
  for (const s of input.sales) {
    const m = monthOf(s.at);
    if (!inWindow.has(m)) continue;
    sales12m += s.cents;
    if (m === current) salesThisMonth += s.cents;
    if (perCreator[s.creatorId]) perCreator[s.creatorId].sales12m += s.cents;
  }

  return {
    months,
    creatorCount: input.creators.length,
    newThisMonth: signupCount.get(current) ?? 0,
    byStatus,
    byPlan,
    signups: months.map((m) => ({ month: m, count: signupCount.get(m) ?? 0 })),
    revenueByMonth: months.map((m) => revenueRows.get(m)!),
    revenueThisMonth: revenueRows.get(current)!.total,
    revenue12m,
    revenueBySource12m,
    salesThisMonth,
    sales12m,
    perCreator,
  };
}
