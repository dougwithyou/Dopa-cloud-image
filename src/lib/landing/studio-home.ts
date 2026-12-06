// Página principal del estudio: normaliza el contacto que escribe el fotógrafo
// y arma los enlaces públicos. Funciones puras (sin imports), probadas con node.

/** "@hi.dopa", "instagram.com/hi.dopa/" o "hi.dopa" → "hi.dopa". Null si no sirve. */
export function normalizeInstagram(input: string | null | undefined): string | null {
  let v = (input ?? "").trim();
  if (!v) return null;
  v = v.replace(/^https?:\/\//i, "").replace(/^(www\.)?instagram\.com\//i, "").replace(/^@/, "");
  v = v.split(/[/?#]/)[0];
  return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null;
}

/** "+1 (786) 555-1234" → "17865551234" (con código de país). Null si no sirve. */
export function normalizeWhatsapp(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  const fromLink = raw.match(/wa\.me\/(\d+)/i)?.[1];
  const digits = (fromLink ?? raw).replace(/^00/, "").replace(/\D/g, "");
  return /^[0-9]{7,15}$/.test(digits) ? digits : null;
}

/** "estudio.com" → "https://estudio.com". Solo https. Null si no sirve. */
export function normalizeWebsite(input: string | null | undefined): string | null {
  let v = (input ?? "").trim();
  if (!v) return null;
  if (/^http:\/\//i.test(v)) v = v.replace(/^http:\/\//i, "https://");
  if (!/^https:\/\//i.test(v)) v = `https://${v}`;
  if (v.length > 300 || /\s/.test(v)) return null;
  try {
    const url = new URL(v);
    if (url.protocol !== "https:" || !/\.[a-z]{2,}$/i.test(url.hostname)) return null;
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function normalizeEmail(input: string | null | undefined): string | null {
  const v = (input ?? "").trim().toLowerCase();
  if (!v) return null;
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
}

export type ContactKind = "instagram" | "whatsapp" | "email" | "website";
export type ContactLink = { kind: ContactKind; href: string; label: string };

/** Enlaces de contacto de la página principal, en orden fijo. */
export function contactLinks(home: {
  home_instagram: string | null;
  home_whatsapp: string | null;
  home_email: string | null;
  home_website: string | null;
}): ContactLink[] {
  const links: ContactLink[] = [];
  if (home.home_instagram) links.push({ kind: "instagram", href: `https://instagram.com/${home.home_instagram}`, label: `@${home.home_instagram}` });
  if (home.home_whatsapp) links.push({ kind: "whatsapp", href: `https://wa.me/${home.home_whatsapp}`, label: `+${home.home_whatsapp}` });
  if (home.home_email) links.push({ kind: "email", href: `mailto:${home.home_email}`, label: home.home_email });
  if (home.home_website) links.push({ kind: "website", href: home.home_website, label: home.home_website.replace(/^https:\/\/(www\.)?/, "") });
  return links;
}
