/**
 * Lo que le falta a una página de reserva para no verse vacía al publicarse.
 * - cover: sin foto de portada ni fotos en la galería, el inicio queda como un
 *   bloque de color. Sin portada no se puede publicar.
 * - price: sin precio, la página no dice cuánto cuesta la sesión.
 * - description: sin subtítulo ni texto de "Sobre la sesión", no explica nada.
 */
export type LandingGap = "cover" | "price" | "description";

type Text = string | null | undefined;

export function landingGaps(p: {
  hero_image_url: Text;
  gallery: readonly { url?: Text }[] | null | undefined;
  base_price_cents: number | null | undefined;
  subheadline_en: Text;
  subheadline_es: Text;
  about_body_en: Text;
  about_body_es: Text;
}): LandingGap[] {
  const has = (v: Text) => Boolean(v && v.trim());
  const gaps: LandingGap[] = [];
  if (!has(p.hero_image_url) && !(p.gallery ?? []).some((g) => has(g.url))) gaps.push("cover");
  if (!p.base_price_cents || p.base_price_cents <= 0) gaps.push("price");
  if (![p.subheadline_en, p.subheadline_es, p.about_body_en, p.about_body_es].some(has)) gaps.push("description");
  return gaps;
}

/** Sin portada no se publica; lo demás es un aviso. */
export const blocksPublishing = (gaps: readonly LandingGap[]) => gaps.includes("cover");
