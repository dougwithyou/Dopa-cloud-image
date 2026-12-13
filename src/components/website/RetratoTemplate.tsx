import { StudioBrand } from "@/components/studio-brand";
import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { pickBi } from "@/lib/website/content";
import { ContactIcon, WImg, WLink, plain, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";

/** Iniciales del estudio para el monograma (máximo 2 letras). */
function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? "")).toUpperCase();
}

/**
 * Plantilla "Retrato": foto a pantalla completa con el nombre en letra fina,
 * fotos superpuestas en "sobre mí", portafolio por carpetas con su nombre
 * encima y paquetes con el precio de cada sesión.
 */
export function RetratoTemplate({ view, t, preview }: TemplateProps) {
  const { content: c, locale: loc, studio } = view;
  const links = siteLinks(view);
  const hero = c.hero.images.map((i) => view.image(i));
  const aboutImg = view.image(c.about.image);
  const title = plain(pickBi(loc, c.hero.title) || studio.name);
  const eyebrow = pickBi(loc, c.hero.eyebrow);
  const lead = pickBi(loc, c.hero.lead);
  const showAbout = c.about.show;
  const showSessions = c.sessions.show && view.sessions.length > 0;
  const sections = view.portfolio.slice(0, 4);
  const showPortfolio = c.portfolio.show && sections.length > 0;
  const showTestimonials = c.testimonials.show && c.testimonials.items.length > 0;
  const display = "font-[family-name:var(--font-w-display)]";
  const caps = "text-[11px] uppercase tracking-[0.14em]";
  const mark = initials(studio.name);
  const Heading = ({ children }: { children: React.ReactNode }) => (
    <div className="flex items-center gap-6">
      <h2 className={`${display} shrink-0 text-[clamp(24px,3vw,32px)] font-normal tracking-[0.02em]`}>{children}</h2>
      <span className="h-px flex-1 bg-[var(--w-accent)]/60" />
    </div>
  );
  const navLink = `${caps} hover:text-[var(--w-accent)]`;

  return (
    <div className="min-h-screen bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[var(--w-ink)]">
      {/* Portada */}
      <section className="relative flex min-h-[88svh] flex-col overflow-hidden bg-[var(--w-bg)]">
        {/* La foto ocupa la derecha (en el teléfono, todo el fondo) y se funde con el fondo donde va el título. */}
        <WImg img={hero[0]} alt={title} eager className="absolute inset-0 h-full w-full md:left-[36%] md:w-[64%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--w-bg)] via-[var(--w-bg)]/65 to-[var(--w-bg)]/25 md:hidden" />
        <div className="absolute inset-y-0 left-[36%] hidden w-[26%] bg-gradient-to-r from-[var(--w-bg)] via-[var(--w-bg)]/50 to-transparent md:block" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--w-bg)]/80 to-transparent" />
        <header className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-5 sm:px-12">
          <nav className="flex gap-6">
            {showAbout ? <a href="#about" className={`${navLink} hidden sm:inline`}>{t("navAbout")}</a> : null}
            {showPortfolio ? <a href="#portfolio" className={`${navLink} hidden sm:inline`}>{t("navPortfolio")}</a> : null}
          </nav>
          {studio.logoUrl ? (
            <StudioBrand brand={{ name: studio.name, logoUrl: studio.logoUrl }} size="sm" />
          ) : (
            <span className={`${display} text-[22px] font-light tracking-[-0.04em] text-[var(--w-accent)]`}>{mark}</span>
          )}
          <nav className="flex items-center justify-end gap-6">
            {showSessions ? <a href="#sessions" className={`${navLink} hidden sm:inline`}>{t("navSessions")}</a> : null}
            <a href="#contact" className={`${navLink} hidden sm:inline`}>{t("navContact")}</a>
            <span className={`${caps} text-[var(--w-muted)]`}>
              <LocaleSwitch />
            </span>
          </nav>
        </header>
        <div className="relative flex flex-1 flex-col justify-end px-5 py-10 sm:px-12 md:justify-center">
          <h1 className={`${display} max-w-[14ch] text-[clamp(40px,7vw,88px)] font-light leading-[1.02] tracking-[0.03em] text-[var(--w-accent)]`}>{title}</h1>
          {eyebrow ? <p className="mt-4 text-[13px] uppercase tracking-[0.12em]">{eyebrow}</p> : null}
          {lead ? <p className="mt-4 max-w-[44ch] text-[14px] leading-relaxed text-[var(--w-ink)]/80">{lead}</p> : null}
          <WLink
            href={links.sessions}
            preview={preview}
            className={`${caps} mt-8 self-start border border-[var(--w-accent)] px-8 py-3 font-medium text-[var(--w-ink)] transition hover:bg-[var(--w-accent)] hover:text-[var(--w-on-accent)]`}
          >
            {t("bookSession")}
          </WLink>
        </div>
        {c.about.stats.length ? (
          <div className="relative flex gap-10 px-5 pb-8 sm:px-12">
            {c.about.stats.map((s, i) => (
              <div key={i} className={`${caps} text-[10px] leading-relaxed`}>
                <div className="text-[12px]">{s.value}</div>
                {pickBi(loc, s.label)}
              </div>
            ))}
          </div>
        ) : null}
        {view.contacts.length ? (
          <div className="absolute bottom-0 right-5 top-24 hidden flex-col items-center gap-4 sm:right-12 sm:flex">
            <span className="h-24 w-px bg-[var(--w-accent)]/70" />
            {view.contacts.map((l) => (
              <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" aria-label={l.label} className="hover:text-[var(--w-accent)]">
                <ContactIcon kind={l.kind} />
              </a>
            ))}
            <span className="w-px flex-1 bg-[var(--w-accent)]/70" />
          </div>
        ) : null}
      </section>

      {/* Sobre mí */}
      {showAbout ? (
        <section id="about" className="relative mx-auto grid max-w-[1100px] items-center gap-12 px-5 py-20 sm:px-12 md:grid-cols-2">
          <span className="absolute left-0 right-1/2 top-[30%] hidden h-px bg-[var(--w-accent)]/60 md:block" />
          <div className="relative mx-auto h-[420px] w-full max-w-[420px]">
            <WImg img={hero[1] ?? hero[0]} alt="" className="absolute right-0 top-0 h-[190px] w-[62%] shadow-[0_10px_30px_rgba(0,0,0,0.12)]" />
            <WImg img={aboutImg} alt={studio.name} className="absolute bottom-0 left-0 h-[320px] w-[62%] shadow-[0_10px_30px_rgba(0,0,0,0.12)]" />
          </div>
          <div>
            <h2 className={`${display} text-[clamp(26px,3vw,34px)] font-normal tracking-[0.02em]`}>
              {plain(pickBi(loc, c.about.heading) || t("aboutEyebrow"))}
            </h2>
            <p className="mt-6 whitespace-pre-line text-[12px] uppercase leading-[1.9] tracking-[0.06em] text-[var(--w-muted)]">
              {pickBi(loc, c.about.body)}
            </p>
          </div>
        </section>
      ) : null}

      {/* Portafolio por carpetas */}
      {showPortfolio ? (
        <section id="portfolio" className="mx-auto max-w-[1100px] px-5 py-14 sm:px-12">
          <Heading>{plain(pickBi(loc, c.portfolio.heading) || t("portfolioEyebrow"))}</Heading>
          {pickBi(loc, c.portfolio.lead) ? <p className="mt-4 max-w-[60ch] text-[14px] text-[var(--w-muted)]">{pickBi(loc, c.portfolio.lead)}</p> : null}
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
            {sections.map((s) => (
              <WLink key={s.id} href={links.portfolioSection(s.slug)} preview={preview} className="group relative block aspect-[3/5] overflow-hidden">
                <WImg img={{ src: s.photos[0].previewUrl, position: "50% 50%" }} alt={s.title} className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-105" />
                <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-[var(--w-ink)]/35 py-5 text-center text-[13px] uppercase tracking-[0.14em] text-white backdrop-blur-[1px]">
                  {s.title}
                </span>
              </WLink>
            ))}
          </div>
        </section>
      ) : null}

      {/* Sesiones como paquetes */}
      {showSessions ? (
        <section id="sessions" className="mx-auto max-w-[1100px] px-5 py-14 sm:px-12">
          <Heading>{plain(pickBi(loc, c.sessions.heading) || t("sessionsEyebrow"))}</Heading>
          {pickBi(loc, c.sessions.lead) ? <p className="mt-4 max-w-[60ch] text-[14px] text-[var(--w-muted)]">{pickBi(loc, c.sessions.lead)}</p> : null}
          <div className="mt-10 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {view.sessions.slice(0, 6).map((s, i) => (
              <div key={s.slug} className={`border bg-[var(--w-bg)] ${i === 2 ? "border-[var(--w-accent)]/70 lg:-mt-3" : "border-[var(--w-line)]"} shadow-[0_6px_24px_rgba(0,0,0,0.06)]`}>
                <div className="relative h-[130px] overflow-hidden">
                  <WImg img={s.image} alt={s.title} className="absolute inset-0 h-full w-full" />
                  <div className="absolute inset-0 bg-black/30" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center text-[13px] uppercase tracking-[0.12em] text-white">
                    <span>{s.title}</span>
                    {s.price ? <span className="mt-1">{s.price}</span> : null}
                  </div>
                </div>
                <dl className="px-4 pb-5 pt-3 text-[11px] uppercase tracking-[0.06em] text-[var(--w-muted)]">
                  {s.people ? (
                    <div className="flex justify-between border-b border-[var(--w-line)] py-2.5">
                      <dt>{t("people")}</dt>
                      <dd className="text-[var(--w-ink)]">{t("upToShort", { count: s.people })}</dd>
                    </div>
                  ) : null}
                  {s.price ? (
                    <div className="flex justify-between border-b border-[var(--w-line)] py-2.5">
                      <dt>{t("price")}</dt>
                      <dd className="text-[var(--w-ink)]">{t("from", { price: s.price })}</dd>
                    </div>
                  ) : null}
                  {s.summary ? <p className="border-b border-[var(--w-line)] py-2.5 normal-case tracking-normal">{s.summary}</p> : null}
                </dl>
                <div className="px-4 pb-5 text-center">
                  <WLink
                    href={links.landing(s.slug)}
                    preview={preview}
                    className={`${caps} inline-block border border-[var(--w-accent)] px-8 py-2 text-[var(--w-ink)] transition hover:bg-[var(--w-accent)] hover:text-[var(--w-on-accent)]`}
                  >
                    {t("book")}
                  </WLink>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Testimonios */}
      {showTestimonials ? (
        <section className="mx-auto max-w-[1100px] px-5 py-14 sm:px-12">
          <div className="grid gap-4 md:grid-cols-3">
            {c.testimonials.items.map((q, i) => (
              <figure key={i} className="border border-[var(--w-accent)]/50 px-6 py-8 text-center">
                <figcaption className={`${caps} text-[13px]`}>{q.name}</figcaption>
                <blockquote className="mt-4 text-[11px] uppercase leading-[1.8] tracking-[0.06em] text-[var(--w-muted)]">{pickBi(loc, q.quote)}</blockquote>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Contacto y pie */}
      <footer id="contact" className="mx-auto max-w-[1100px] px-5 pb-10 pt-14 sm:px-12">
        {c.contact.show ? (
          <div className="mb-12 text-center">
            <h2 className={`${display} text-[clamp(26px,3.4vw,40px)] font-light tracking-[0.02em]`}>
              {plain(pickBi(loc, c.contact.heading) || t("contactHeading"))}
            </h2>
            <p className="mx-auto mt-3 max-w-[48ch] text-[14px] text-[var(--w-muted)]">{pickBi(loc, c.contact.body) || t("contactBody")}</p>
            <WLink
              href={links.sessions}
              preview={preview}
              className={`${caps} mt-7 inline-block border border-[var(--w-accent)] px-8 py-3 transition hover:bg-[var(--w-accent)] hover:text-[var(--w-on-accent)]`}
            >
              {t("bookSession")}
            </WLink>
            <WebsiteContactForm view={view} t={t} preview={preview} />
          </div>
        ) : null}
        <div className="grid gap-8 border-t border-[var(--w-line)] pt-8 text-[11px] uppercase tracking-[0.08em] text-[var(--w-muted)] sm:grid-cols-3">
          <div>
            <span className={`${display} block text-[22px] normal-case tracking-[-0.04em] text-[var(--w-accent)]`}>{mark}</span>
            <span className="mt-2 block">{studio.name}</span>
          </div>
          <div className="flex flex-col gap-2">
            {view.contacts.map((l) => (
              <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" className="inline-flex items-center gap-2 normal-case tracking-normal hover:text-[var(--w-accent)]">
                <ContactIcon kind={l.kind} className="h-3.5 w-3.5" /> {l.label}
              </a>
            ))}
          </div>
          <div className="flex gap-5 sm:justify-end">
            <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
            <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
          </div>
        </div>
      </footer>
    </div>
  );
}
