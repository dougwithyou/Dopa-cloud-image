import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { ContactIcon, FaqList, WBrand, WImg, WLink, WMenu, plain, portfolioPhotos, siteData, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";

/**
 * Plantilla "Sol": alegre y con fuerza. Foto junto a un bloque de color con
 * el titular grueso en mayúsculas, mosaico de tres columnas y un bloque de
 * "sobre mí" con el título enorme encima de la foto.
 */
export function SolTemplate({ view, t, preview }: TemplateProps) {
  const { studio } = view;
  const { c, tx, hero, aboutImg, faq, testimonials, show } = siteData(view);
  const links = siteLinks(view);
  const heavy = "font-[family-name:var(--font-w-heavy)] font-black uppercase [font-stretch:78%]";
  const small = "text-[12px] font-semibold uppercase tracking-[0.12em]";
  const title = plain(tx(c.hero.title) || studio.name);
  const photos = portfolioPhotos(view, 9);
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[var(--w-ink)]">
      {/* Portada */}
      <section className="grid min-h-[88svh] md:grid-cols-2">
        <WImg img={hero[0] ?? null} alt={title} eager className="order-2 h-[56svh] w-full md:order-none md:h-full" />
        <div className="order-1 flex flex-col bg-[var(--w-surface)] px-6 py-5 sm:px-10 md:order-none">
          <header className="flex items-center justify-between gap-4">
            <WBrand view={view} preview={preview} />
            <div className={`${small} flex items-center gap-3 text-[var(--w-ink)] md:gap-5`}>
              <span className="hidden md:inline">
                <LocaleSwitch />
              </span>
              <WLink href={links.sessions} preview={preview} className="inline-flex min-h-11 items-center">
                <span className="border-b-2 border-current">{t("book")}</span>
              </WLink>
              <WMenu view={view} t={t} preview={preview} show={{ about: show.about, sessions: show.sessions, portfolio: show.portfolio, contact: show.contact }} className="-mr-2" />
            </div>
          </header>
          <div className="flex flex-1 flex-col items-end justify-center py-12 text-right">
            <h1 className={`${heavy} text-[clamp(44px,6.6vw,92px)] leading-[0.9] text-[var(--w-ink)]`}>{title}</h1>
            {tx(c.hero.lead) ? <p className="mt-6 max-w-[40ch] text-[16px] text-[var(--w-ink)]">{tx(c.hero.lead)}</p> : null}
            <WLink
              href={show.portfolio ? links.portfolio : links.sessions}
              preview={preview}
              className={`${small} mt-8 border-2 border-[var(--w-accent)] px-6 py-3 text-[var(--w-accent)] transition hover:bg-[var(--w-accent)] hover:text-[var(--w-on-accent)]`}
            >
              {show.portfolio ? t("explore") : t("bookSession")}
            </WLink>
          </div>
        </div>
      </section>

      {/* Presentación + portafolio */}
      {show.portfolio || show.about ? (
        <section id="portfolio" className="mx-auto max-w-[1200px] px-5 py-16 sm:px-10">
          <div className="grid gap-8 md:grid-cols-[1.4fr_1fr]">
            <div>
              {tx(c.hero.eyebrow) ? <p className="text-[12px] text-[var(--w-muted)]">{tx(c.hero.eyebrow)}</p> : null}
              <h2 className={`${heavy} mt-2 text-[clamp(36px,5vw,64px)] leading-[0.92] text-[var(--w-ink)]`}>
                {plain(tx(c.portfolio.heading) || t("portfolioHeading"))}
              </h2>
            </div>
            <div className="text-[13px] leading-relaxed text-[var(--w-muted)]">
              {tx(c.portfolio.lead) || tx(c.hero.lead) ? <p>{tx(c.portfolio.lead) || tx(c.hero.lead)}</p> : null}
            </div>
          </div>
          {show.portfolio ? (
            <>
              <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
                {photos.map((p) => (
                  <WImg key={p.id} img={{ src: p.src, position: "50% 40%" }} alt={p.section} className="aspect-[3/4] w-full" />
                ))}
              </div>
              <div className="mt-10 text-center">
                <WLink href={links.portfolio} preview={preview} className={`${small} inline-block bg-[var(--w-accent)] px-6 py-3 text-[var(--w-on-accent)]`}>
                  {t("seePortfolio")}
                </WLink>
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      {/* Sobre mí: título enorme sobre la foto */}
      {show.about ? (
        <section id="about" className="relative grid md:grid-cols-2">
          <div className="relative order-2 bg-[var(--w-surface)] px-6 pb-14 pt-6 sm:px-10 md:order-1 md:pt-36">
            <h2 className={`${heavy} relative z-10 text-[clamp(40px,6vw,84px)] leading-[0.9] text-[var(--w-ink)] md:absolute md:left-10 md:right-[-30%] md:top-10`}>
              {plain(tx(c.about.heading) || t("aboutEyebrow"))}
            </h2>
            {tx(c.about.body) ? <p className="mt-6 max-w-[52ch] text-[14px] leading-relaxed md:mt-16">{tx(c.about.body)}</p> : null}
            {c.about.stats.length ? (
              <ul className="mt-6 space-y-2 text-[13px]">
                {c.about.stats.map((s, i) => (
                  <li key={i} className="flex items-baseline gap-3">
                    <span className={`${heavy} text-[26px] text-[var(--w-accent)]`}>{s.value}</span>
                    <span>{tx(s.label)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <a href="#contact" className={`${small} mt-8 inline-block bg-[var(--w-accent)] px-5 py-3 text-[var(--w-on-accent)]`}>
              {t("navContact")}
            </a>
          </div>
          <WImg img={aboutImg ?? hero[1] ?? null} alt={studio.name} className="order-1 h-[60svh] w-full md:order-2 md:h-full md:min-h-[620px]" />
        </section>
      ) : null}

      {/* Sesiones */}
      {show.sessions ? (
        <section id="sessions" className="mx-auto max-w-[1200px] px-5 py-20 sm:px-10">
          <h2 className={`${heavy} text-[clamp(34px,4.6vw,58px)] leading-[0.92] text-[var(--w-ink)]`}>{plain(tx(c.sessions.heading) || t("sessionsHeading"))}</h2>
          {tx(c.sessions.lead) ? <p className="mt-3 max-w-[56ch] text-[14px] text-[var(--w-muted)]">{tx(c.sessions.lead)}</p> : null}
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {view.sessions.slice(0, 6).map((s) => (
              <WLink key={s.slug} href={links.landing(s.slug)} preview={preview} className="group block">
                <WImg img={s.image} alt={s.title} className="aspect-[4/5] w-full" />
                <div className="flex items-start justify-between gap-3 border-b-2 border-[var(--w-accent)] py-4">
                  <h3 className={`${heavy} text-[24px] leading-none`}>{s.title}</h3>
                  {s.price ? <span className="shrink-0 text-[13px] font-semibold">{t("from", { price: s.price })}</span> : null}
                </div>
              </WLink>
            ))}
          </div>
        </section>
      ) : null}

      {show.testimonials ? (
        <section className="px-6 py-16 text-center">
          <p aria-hidden className="text-[22px] tracking-[0.6em] text-[var(--w-accent)]">★★★</p>
          <h2 className="mt-3 text-[13px] uppercase tracking-[0.3em] text-[var(--w-muted)]">{plain(tx(c.testimonials.heading) || t("testimonialsHeading"))}</h2>
          <div className="mx-auto mt-10 grid max-w-[1100px] gap-10 md:grid-cols-3">
            {testimonials.map((q, i) => (
              <figure key={i}>
                <blockquote className="text-[15px] leading-relaxed">“{tx(q.quote)}”</blockquote>
                <figcaption className={`${small} mt-4 text-[var(--w-accent)]`}>{q.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {show.faq ? (
        <section className="mx-auto max-w-[820px] px-6 pb-16">
          <h2 className={`${heavy} text-[clamp(30px,4vw,48px)] leading-[0.92] text-[var(--w-ink)]`}>{plain(tx(c.faq.heading) || t("faqHeading"))}</h2>
          <FaqList items={faq} tx={tx} className="mt-6" itemClass="border-b-2 border-[var(--w-line)]" qClass="text-[15px] font-semibold" aClass="pb-4 text-[14px] leading-relaxed text-[var(--w-muted)]" />
        </section>
      ) : null}

      {show.contact ? (
        <section id="contact" className="bg-[var(--w-accent)] px-6 py-20 text-center text-[var(--w-on-accent)]">
          <h2 className={`${heavy} mx-auto max-w-[14ch] text-[clamp(40px,7vw,96px)] leading-[0.9] text-[var(--w-dark)]`}>
            {plain(tx(c.contact.heading) || t("contactHeading"))}
          </h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-[15px]">{tx(c.contact.body) || t("contactBody")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <WLink href={links.sessions} preview={preview} className={`${small} bg-[var(--w-dark)] px-7 py-3.5 text-[var(--w-on-dark)]`}>
              {t("bookSession")}
            </WLink>
            {view.contacts.map((l) => (
              <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" className={`${small} inline-flex items-center gap-2 border-2 border-current px-5 py-3`}>
                <ContactIcon kind={l.kind} /> {l.label}
              </a>
            ))}
          </div>
          <WebsiteContactForm view={view} t={t} preview={preview} tone="accent" />
        </section>
      ) : null}

      <footer className={`${small} flex flex-wrap items-center justify-between gap-3 px-5 py-6 text-[var(--w-muted)] sm:px-10`}>
        <span>
          © {year} {studio.name}
        </span>
        <span className="flex gap-4">
          <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
          <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
        </span>
      </footer>
    </div>
  );
}
