import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  HOST_STUDIO_HEADER,
  classifyHost,
  encodeHostStudio,
  rootDomainFrom,
  studioRoute,
  type HostStudio,
} from "@/lib/domains/host";
import { LOCALE_COOKIE, LOCALE_HEADER, isLocale, localeFromAcceptLanguage } from "@/i18n/config";
import { localizedPath, splitLocalePath } from "@/lib/seo";

const PROTECTED_PREFIXES = ["/dashboard", "/onboarding", "/portal", "/acceso", "/preview", "/design", "/reset-password"];

const ROOT_DOMAIN = rootDomainFrom(process.env.NEXT_PUBLIC_APP_URL);
const APP_BASE = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

// Estudio de cada host, en memoria de la instancia (~60 s): un cambio de
// dirección o de logo tarda como mucho eso en verse.
const HOST_TTL_MS = 60_000;
type HostEntry = { studio: HostStudio | null; domainAllowed: boolean };
const hostCache = new Map<string, HostEntry & { until: number }>();

// resolve_studio_host ya no se puede llamar con la clave pública: el proxy la
// llama con la clave de servidor (sin sesión ni cookies).
let hostDb: SupabaseClient | null = null;
function hostLookupDb(): SupabaseClient {
  hostDb ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return hostDb;
}

async function resolveHost(
  key: string,
  args: { p_subdomain?: string; p_domain?: string },
): Promise<HostEntry> {
  const hit = hostCache.get(key);
  if (hit && hit.until > Date.now()) return hit;
  const { data, error } = await hostLookupDb().rpc("resolve_studio_host", args);
  if (error) {
    console.error("[proxy] resolve_studio_host", error.message);
    return hit ?? { studio: null, domainAllowed: true }; // ante un error, lo último conocido (sin guardar)
  }
  const row = (
    data as
      | { id: string; booking_slug: string; business_name: string; brand_logo_url: string | null; domain_allowed: boolean | null }[]
      | null
  )?.[0];
  const entry: HostEntry = {
    studio: row ? { id: row.id, slug: row.booking_slug, name: row.business_name, logoUrl: row.brand_logo_url } : null,
    domainAllowed: row?.domain_allowed !== false,
  };
  if (hostCache.size > 5000) hostCache.clear();
  hostCache.set(key, { ...entry, until: Date.now() + HOST_TTL_MS });
  return entry;
}

/**
 * Refresca la sesión de Supabase en cada request, protege las rutas privadas y
 * atiende la dirección propia de cada estudio ({slug}.hidopacloud.com): ahí
 * muestra su catálogo en "/", deja pasar lo que ven sus clientes y manda el
 * panel a la app. La autorización real (RLS + comprobaciones en servidor) vive
 * en las páginas y Route Handlers; esto es solo la primera barrera.
 */
export async function proxy(request: NextRequest) {
  // Nunca se confía en el encabezado del estudio si viene de afuera.
  const forwarded = new Headers(request.headers);
  forwarded.delete(HOST_STUDIO_HEADER);
  forwarded.delete(LOCALE_HEADER);
  let rewriteTo: URL | null = null;

  let pendingCookies: PendingCookie[] = [];
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        pendingCookies = cookiesToSet;
      },
    },
  });

  const { pathname, search } = request.nextUrl;
  const host = classifyHost(request.headers.get("host"), ROOT_DOMAIN);

  if (host.kind !== "app") {
    const { studio, domainAllowed } =
      host.kind === "subdomain"
        ? await resolveHost(`s:${host.label}`, { p_subdomain: host.label })
        : await resolveHost(`d:${host.domain}`, { p_domain: host.domain });
    // Dirección sin estudio: a la página principal.
    if (!studio) return NextResponse.redirect(APP_BASE, 307);
    // Dominio propio de un plan que ya no lo incluye: al subdominio del estudio.
    if (!domainAllowed && ROOT_DOMAIN) {
      return NextResponse.redirect(`https://${studio.slug}.${ROOT_DOMAIN}${pathname}${search}`, 307);
    }
    const route = studioRoute(pathname, studio.slug);
    if (route.action === "app") return NextResponse.redirect(`${APP_BASE}${pathname}${search}`, 307);
    if (route.action === "redirect") {
      const url = request.nextUrl.clone();
      url.pathname = route.pathname;
      return NextResponse.redirect(url, 308);
    }
    if (route.action === "rewrite") {
      rewriteTo = request.nextUrl.clone();
      rewriteTo.pathname = route.pathname;
    }
    forwarded.set(HOST_STUDIO_HEADER, encodeHostStudio(studio));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // Páginas públicas de la plataforma en dos idiomas: inglés en "/join", español
  // en "/es/join". El idioma lo dice la dirección (lo que ve Google), no la cookie.
  let cacheable = false;
  const localized = host.kind === "app" ? splitLocalePath(pathname) : null;
  if (localized) {
    const isGet = request.method === "GET" || request.method === "HEAD";
    // Con sesión, la portada lleva a su panel o portal.
    if (user && localized.path === "/" && isGet) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/home";
      url.search = "";
      return withCookies(NextResponse.redirect(url, 307), pendingCookies);
    }
    if (localized.locale === "es") {
      // La misma página, con el idioma en la consulta para que la caché no mezcle idiomas.
      rewriteTo = request.nextUrl.clone();
      rewriteTo.pathname = localized.path;
      rewriteTo.searchParams.set("hl", "es");
      forwarded.set(LOCALE_HEADER, "es");
    } else {
      const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
      const preferred = isLocale(chosen) ? chosen : localeFromAcceptLanguage(request.headers.get("accept-language"));
      const hl = request.nextUrl.searchParams.get("hl");
      // Quien prefiere español (o llega con ?hl=es) va a la dirección en español.
      if (isGet && (hl === "es" || (hl === null && preferred === "es"))) {
        const url = request.nextUrl.clone();
        url.pathname = localizedPath(localized.path, "es");
        url.searchParams.delete("hl");
        return withCookies(NextResponse.redirect(url, 307), pendingCookies);
      }
      forwarded.set(LOCALE_HEADER, "en");
    }
    cacheable = localized.path === "/" && !user && isGet;
  }

  // La sesión refrescada (request.cookies.set actualiza el encabezado) llega a las páginas.
  const cookie = request.headers.get("cookie");
  if (cookie) forwarded.set("cookie", cookie);
  else forwarded.delete("cookie");

  const response = rewriteTo
    ? NextResponse.rewrite(rewriteTo, { request: { headers: forwarded } })
    : NextResponse.next({ request: { headers: forwarded } });
  withCookies(response, pendingCookies);

  // Portada sin sesión: igual para todos en cada idioma, así que el CDN de Vercel
  // la guarda 5 minutos (y sirve la copia anterior mientras arma la nueva).
  if (cacheable && pendingCookies.length === 0) {
    response.headers.set("Vercel-CDN-Cache-Control", "max-age=300, stale-while-revalidate=86400");
    return response;
  }

  // Id anónimo de visitante (sin datos personales) para contar visitantes
  // únicos en el embudo de las landings de Reservas.
  if (!request.cookies.get("hd_vid")) {
    response.cookies.set("hd_vid", crypto.randomUUID(), {
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      httpOnly: true,
      path: "/",
    });
  }

  return response;
}

type PendingCookie = { name: string; value: string; options: Parameters<NextResponse["cookies"]["set"]>[2] };

/** Copia a la respuesta las cookies de sesión que Supabase refrescó. */
function withCookies(response: NextResponse, cookies: PendingCookie[]): NextResponse {
  cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
}

export const config = {
  matcher: [
    // Todo excepto estáticos, el webhook de Stripe, el cron y los avisos de CSP (no usan sesión).
    "/((?!_next/static|_next/image|favicon.ico|api/stripe/webhook|api/labs|api/cron|api/csp-report|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
