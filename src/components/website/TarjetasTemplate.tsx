import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import type { ResolvedImage } from "@/lib/website/server";
import { ContactIcon, Emph, FaqList, WBrand, WImg, WLink, plain, portfolioPhotos, siteData, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/** Tarjeta grande con foto de fondo, título en serif y flecha. */
function PhotoCard({ img, title, sub, href, preview, external }: { img: ResolvedImage | null; title: string; sub?: string | null; href: string; preview?: boolean; external?: boolean }) {
  const inner = (
    <>
      <WImg img={img} alt="" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--w-dark)]/90 via-[var(--w-dark)]/60 to-[var(--w-dark)]/10" />
      <div className="relative flex h-full items-center justify-between gap-3 px-5 text-[var(--w-on-dark)]">
        <div className="min-w-0">
          <h3 className="max-w-[12ch] font-[family-name:var(--font-w-serif)] text-[25px] leading-[1.05]">{title}</h3>
          {sub ? <p className="mt-1 text-[13px]">{sub}</p> : null}
        </div>
        <Chevron />
      </div>
    </>
  );
  const cls = "relative block h-[104px] overflow-hidden rounded-2xl bg-[var(--w-surface)] shadow-[0_8px_24px_rgba(0,0,0,0.18)]";
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <WLink href={href} preview={preview} className={cls}>
      {inner}
    </WLink>
  );
}

/**
 * Plantilla "Tarjetas": como una tarjeta de presentación en el teléfono.
 * Nombre grande junto a la foto, tarjetas con foto para cada sesión, y al
 * lado (o debajo en el teléfono) quién soy, dudas, cifras y redes.
 */
export function TarjetasTemplate({ view, t, preview }: TemplateProps) {
  const { studio } = view;
  const { c, tx, hero, aboutImg, faq, testimonials, show } = siteData(view);
  const links = siteLinks(view);
  const name = tx(c.hero.title) || studio.name;
  const serif = "font-[family-name:var(--font-w-serif)]";
  const caps = "text-[12px] uppercase tracking-[0.12em]";
  const photos = portfolioPhotos(view, 2);
  const chat = view.contacts.find((l) => l.kind === "whatsapp") ?? view.contacts.find((l) => l.kind === "instagram") ?? view.contacts[0];
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[var(--w-surface)] px-3 py-6 font-[family-name:var(--font-w-sans)] text-[var(--w-ink)] sm:px-6 sm:py-12">
      <div className="mx-auto grid max-w-[960px] items-start gap-6 md:grid-cols-2">
        {/* Panel 1 */}
        <div className="overflow-hidden rounded-[30px] bg-[var(--w-bg)] shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
          <div className="relative h-[460px] overflow-hidden">
            <WImg img={hero[0] ?? aboutImg} alt={plain(name)} eager className="absolute inset-y-0 right-0 h-full w-[68%]" />
            <div className="absolute inset-y-0 left-[32%] w-[30%] bg-gradient-to-r from-[var(--w-bg)] to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--w-bg)] to-transparent" />
            <div className="absolute left-5 top-5 z-10">
              <WBrand view={view} preview={preview} />
            </div>
            <div className="absolute right-5 top-5 rounded-full bg-[var(--w-bg)]/85 px-3.5 py-2 text-[12px] uppercase tracking-[0.12em] backdrop-blur">
              <LocaleSwitch />
            </div>
            <div className="relative flex h-full max-w-[62%] flex-col justify-center pl-6">
              {tx(c.hero.eyebrow) ? <p className={`${caps} text-[var(--w-muted)]`}>{tx(c.hero.eyebrow)}</p> : null}
              <h1 className={`${serif} mt-2 text-[clamp(42px,10vw,56px)] leading-[0.95]`}>
                <Emph value={name} emClass="text-[var(--w-accent)]" />
              </h1>
              {tx(c.hero.lead) ? <p className="mt-4 max-w-[22ch] text-[14px] leading-snug text-[var(--w-muted)]">{tx(c.hero.lead)}</p> : null}
            </div>
          </div>

          <div id="sessions" className="space-y-3 px-4 pb-6">
            {show.sessions
              ? view.sessions.slice(0, 5).map((s) => (
                  <PhotoCard key={s.slug} img={s.image} title={s.title} sub={s.price ? t("from", { price: s.price }) : null} href={links.landing(s.slug)} preview={preview} />
                ))
              : null}
            {show.portfolio ? (
              <PhotoCard img={photos[0] ? { src: photos[0].src, position: "50% 40%" } : null} title={t("navPortfolio")} href={links.portfolio} preview={preview} />
            ) : null}
            {chat ? (
              <PhotoCard img={aboutImg ?? hero[1] ?? null} title={plain(tx(c.contact.heading) || t("navContact"))} sub={chat.label} href={chat.href} external />
            ) : (
              <PhotoCard img={aboutImg ?? hero[1] ?? null} title={t("bookSession")} href={links.sessions} preview={preview} />
            )}
          </div>
        </div>

        {/* Panel 2 */}
        <div className="overflow-hidden rounded-[30px] bg-[var(--w-bg)] shadow-[0_24px_70px_rgba(0,0,0,0.18)] md:mt-24">
          {show.testimonials ? (
            <figure className="m-5 rounded-2xl border border-[var(--w-line)] p-5">
              <blockquote className="text-[14px] leading-relaxed">“{tx(testimonials[0].quote)}”</blockquote>
              <figcaption className={`${caps} mt-3 text-[var(--w-muted)]`}>{testimonials[0].name}</figcaption>
            </figure>
          ) : null}

          {show.about ? (
            <div id="about" className="relative">
              <WImg img={aboutImg ?? hero[1] ?? hero[0] ?? null} alt={studio.name} className="aspect-[4/5] w-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--w-dark)] via-[var(--w-dark)]/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-[var(--w-on-dark)]">
                <h2 className={`${serif} text-[34px] leading-none`}>
                  <Emph value={tx(c.about.heading) || t("aboutEyebrow")} emClass="italic" />
                </h2>
                {tx(c.about.body) ? <p className="mt-3 line-clamp-6 text-[12px] leading-relaxed opacity-85">{tx(c.about.body)}</p> : null}
                <WLink href={links.sessions} preview={preview} className="mt-5 inline-flex items-center gap-3 rounded-full bg-[var(--w-accent)] px-5 py-2.5 text-[12px] text-[var(--w-on-accent)]">
                  {t("bookSession")} <span aria-hidden>→</span>
                </WLink>
              </div>
            </div>
          ) : null}

          {show.faq ? (
            <div className="px-6 py-8">
              <h2 className={`${serif} text-[34px] italic leading-none`}>{plain(tx(c.faq.heading) || t("faqHeading"))}</h2>
              <FaqList items={faq} tx={tx} className="mt-4" itemClass="border-b border-[var(--w-line)]" qClass="text-[13px]" aClass="pb-4 text-[12px] leading-relaxed text-[var(--w-muted)]" />
            </div>
          ) : null}

          {c.about.stats.length ? (
            <div className="grid grid-cols-3 divide-x divide-current/20 bg-[var(--w-dark)] py-6 text-center text-[var(--w-on-dark)]">
              {c.about.stats.map((s, i) => (
                <div key={i} className="px-2">
                  <div className="text-[18px]">{s.value}</div>
                  <div className={`${caps} mt-1 opacity-85`}>{tx(s.label)}</div>
                </div>
              ))}
            </div>
          ) : null}

          <footer id="contact" className="relative overflow-hidden bg-[var(--w-dark)] px-6 pb-7 pt-6 text-[var(--w-on-dark)]">
            {view.contacts.length ? (
              <>
                <p className="text-[12px] opacity-85">{t("followMe")}</p>
                <div className="mt-3 flex gap-2.5">
                  {view.contacts.map((l) => (
                    <a
                      key={l.kind}
                      href={l.href}
                      target={l.kind === "email" ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      aria-label={l.label}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--w-on-dark)] text-[var(--w-dark)]"
                    >
                      <ContactIcon kind={l.kind} />
                    </a>
                  ))}
                </div>
              </>
            ) : null}
            <WebsiteContactForm view={view} t={t} preview={preview} compact tone="dark" />
            <p className="mt-6 text-[12px] opacity-85">
              © {year} {studio.name} · {t("rights")}
            </p>
            <p className="mt-1 flex gap-3 text-[12px] opacity-85">
              <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
              <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
            </p>
            <span aria-hidden className={`${serif} pointer-events-none absolute -bottom-3 right-4 text-[64px] italic leading-none opacity-15`}>
              {plain(name).split(/\s+/)[0]}
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
