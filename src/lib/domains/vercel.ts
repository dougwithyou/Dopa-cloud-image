// Dominios propios con la API REST de Vercel (sin dependencias). Sin imports
// de Next ni alias, para poder probarlo con un fetch simulado.

import type { DnsRecord } from "../../types/database.ts";

const API = "https://api.vercel.com";
const FALLBACK_A = "76.76.21.21";
const FALLBACK_CNAME = "cname.vercel-dns.com";

/** Dominios de la plataforma: no se pueden conectar como dominio propio. */
const BLOCKED_SUFFIXES = ["hidopacloud.com", "vercel.app", "vercel.com"];
/** Direcciones exactas que ya usa otra app (el resto de su dominio sí se puede usar). */
const BLOCKED_HOSTS = new Set(["book.hidopastudio.com"]);

/**
 * Normaliza lo que escribe el fotógrafo ("https://Galeria.Estudio.com/") y
 * valida que sea un dominio suyo. Null si no sirve.
 */
export function normalizeDomain(input: string): string | null {
  const d = input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
  if (d.length > 253 || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d)) return null;
  if (!/\.[a-z]{2,}$/.test(d)) return null;
  if (BLOCKED_SUFFIXES.some((s) => d === s || d.endsWith(`.${s}`))) return null;
  if (BLOCKED_HOSTS.has(d)) return null;
  return d;
}

export type ProjectDomain = {
  name: string;
  apexName: string;
  verified: boolean;
  verification?: { type: string; domain: string; value: string; reason?: string }[];
};

export type DomainConfig = {
  misconfigured: boolean;
  recommendedIPv4?: { rank: number; value: string[] }[];
  recommendedCNAME?: { rank: number; value: string }[];
};

/** Registros DNS que el fotógrafo debe crear (los que recomienda Vercel). */
export function dnsRecordsFor(pd: ProjectDomain, config: DomainConfig | null): DnsRecord[] {
  const records: DnsRecord[] = [];
  const apex = pd.apexName || pd.name;
  if (pd.name === apex) {
    const ip = [...(config?.recommendedIPv4 ?? [])].sort((a, b) => a.rank - b.rank)[0]?.value?.[0] ?? FALLBACK_A;
    records.push({ type: "A", name: "@", value: ip });
  } else {
    const cname = [...(config?.recommendedCNAME ?? [])].sort((a, b) => a.rank - b.rank)[0]?.value ?? FALLBACK_CNAME;
    records.push({ type: "CNAME", name: pd.name.slice(0, -(apex.length + 1)), value: cname.replace(/\.$/, "") });
  }
  // Si el dominio ya está en otra cuenta de Vercel, hay que probar que es suyo.
  for (const v of pd.verification ?? []) {
    if (v.type.toUpperCase() !== "TXT") continue;
    const name = v.domain === apex ? "@" : v.domain.endsWith(`.${apex}`) ? v.domain.slice(0, -(apex.length + 1)) : v.domain;
    records.push({ type: "TXT", name, value: v.value });
  }
  return records;
}

export type DomainCheck = { status: "active" | "pending"; dns: DnsRecord[] };

export function domainStatus(pd: ProjectDomain, config: DomainConfig | null): DomainCheck {
  const active = pd.verified && config !== null && !config.misconfigured;
  return { status: active ? "active" : "pending", dns: dnsRecordsFor(pd, config) };
}

export class VercelDomainError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

type Fetch = typeof fetch;

/** Cliente de dominios del proyecto en Vercel. */
export function vercelDomains(opts: { token: string; projectId: string; teamId?: string | null; fetch?: Fetch }) {
  const f = opts.fetch ?? fetch;
  const team = opts.teamId ? `teamId=${encodeURIComponent(opts.teamId)}` : "";
  const q = (path: string) => `${API}${path}${team ? (path.includes("?") ? "&" : "?") + team : ""}`;
  const project = encodeURIComponent(opts.projectId);

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await f(q(path), {
      method,
      headers: { Authorization: `Bearer ${opts.token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as { error?: { code?: string; message?: string } } & T;
    if (!res.ok) throw new VercelDomainError(data.error?.code ?? `http_${res.status}`, data.error?.message ?? res.statusText, res.status);
    return data;
  }

  const projectDomain = (domain: string) => call<ProjectDomain>("GET", `/v9/projects/${project}/domains/${encodeURIComponent(domain)}`);
  const config = async (domain: string) => {
    try {
      return await call<DomainConfig>("GET", `/v6/domains/${encodeURIComponent(domain)}/config`);
    } catch {
      return null;
    }
  };

  /** Estado actual: intenta verificar si hace falta y lee la configuración DNS. */
  async function check(domain: string): Promise<DomainCheck> {
    let pd = await projectDomain(domain);
    if (!pd.verified) {
      try {
        pd = await call<ProjectDomain>("POST", `/v9/projects/${project}/domains/${encodeURIComponent(domain)}/verify`);
      } catch {
        // Sigue sin verificar: se muestran los registros TXT.
      }
    }
    return domainStatus(pd, await config(domain));
  }

  return {
    check,
    /** Agrega el dominio al proyecto (si ya estaba en este proyecto, sigue) y devuelve su estado. */
    async add(domain: string): Promise<DomainCheck> {
      try {
        await call<ProjectDomain>("POST", `/v10/projects/${project}/domains`, { name: domain });
      } catch (err) {
        const e = err as VercelDomainError;
        // Ya está en este proyecto: se continúa con su estado.
        if (!(e instanceof VercelDomainError && e.status === 409 && /already.*(this|your) project|domain_already_in_use_by_project/i.test(`${e.code} ${e.message}`))) {
          throw err;
        }
      }
      return check(domain);
    },
    async remove(domain: string): Promise<void> {
      try {
        await call("DELETE", `/v9/projects/${project}/domains/${encodeURIComponent(domain)}`);
      } catch (err) {
        if (!(err instanceof VercelDomainError && err.status === 404)) throw err;
      }
    },
  };
}
