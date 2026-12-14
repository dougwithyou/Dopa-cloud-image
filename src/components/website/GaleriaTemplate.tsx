import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { ContactIcon, FaqList, WBrand, WImg, WLink, plain, filterSections, siteData, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";
import { PortfolioFilter } from "./PortfolioFilter";

/**
 * Plantilla "Galería": la obra primero. Portada a lo ancho con título serif
 * (las fotos de portada se alternan solas), presentación centrada en serif,
 * pestañas por carpeta y mosaico de cuatro columnas.
 */
export function GaleriaTemplate({ view, t, preview }: TemplateProps) {
  const { studio } = view;
  const { c, tx, hero, faq, testimonials, show } = siteData(view);
  const links = siteLinks(view);
  const title = plain(tx(c.hero.title) || studio.name);
  const intro = plain(tx(c.about.heading));
  const body = tx(c.about.body);
  const caps = "text-[12px] font-semibold uppercase tracking-[0.14em]";
  const serif = "font-[family-name:var(--font-w-text-serif)]";
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[var(--w-ink)]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-4 sm:px-8">
        <nav className={`${caps} hidden items-center gap-6 md:flex`}>
          {show.about ? <a href="#about" className="hover:opacity-70">{t("navAbout")}</a> : null}
          {show.portfolio ? <a href="#portfolio" className="hover:opacity-70">{t("navPortfolio")}</a> : null}
          {show.sessions ? <a href="#sessions" className="hover:opacity-70">{t("navSessions")}</a> : null}
          <a href="#contact" className="hover:opacity-70">{t("navContact")}</a>
        </nav>
        <details className="relative md:hidden">
          <summary className={`${caps} -ml-2 flex min-h-11 cursor-pointer list-none items-center gap-2 px-2 [&::-webkit-details-marker]:hidden`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            {t("menu")}
          </summary>
          <nav className={`${caps} absolute left-0 top-12 z-20 flex min-w-52 flex-col gap-1 border border-[var(--w-line)] bg-[var(--w-bg)] p-4 shadow-lg`}>
            {show.about ? <a href="#about" className="py-2.5">{t("navAbout")}</a> : null}
            {show.portfolio ? <a href="#portfolio" className="py-2.5">{t("navPortfolio")}</a> : null}
            {show.sessions ? <a href="#sessions" className="py-2.5">{t("navSessions")}</a> : null}
            <a href="#contact" className="py-2.5">{t("navContact")}</a>
            <span className="border-t border-[var(--w-line)] pt-3 text-[var(--w-ink)]">
              <LocaleSwitch />
            </span>
          </nav>
        </details>
        <WBrand view={view} preview={preview} />
        <div className="flex items-center justify-end gap-4">
          <span className={`${caps} hidden text-[var(--w-ink)] md:inline`}>
            <LocaleSwitch />
          </span>
          <WLink href={links.sessions} preview={preview} className={`${caps} border-b border-current pb-0.5`}>
            {t("book")}
          </WLink>
        </div>
      </header>

      {/* Portada */}
      <section className="relative mx-2 h-[64svh] min-h-[420px] overflow-hidden bg-[var(--w-surface)] sm:mx-3">
        {hero.length ? (
          hero.map((img, i) => (
            <WImg
              key={i}
              img={img}
              alt={i === 0 ? title : ""}
              eager={i === 0}
              className={`absolute inset-0 h-full w-full ${hero.length > 1 ? `wgal-${i}` : ""}`}
            />
          ))
        ) : (
          <WImg img={null} alt="" className="absolute inset-0 h-full w-full" />
        )}
        {hero.length > 1 ? (
          // Las fotos de portada se alternan con un fundido (cada una 6 s).
          <style>{`@keyframes wGalFade{0%{opacity:0}4%{opacity:1}${Math.round(100 / hero.length)}%{opacity:1}${Math.round(100 / hero.length) + 4}%{opacity:0}100%{opacity:0}}${hero
            .map((_, i) => `.wgal-${i}{opacity:${i === 0 ? 1 : 0};animation:wGalFade ${hero.length * 6}s ${i * 6}s infinite}`)
            .join("")}@media (prefers-reduced-motion:reduce){[class*=wgal-]{animation:none!important}}`}</style>
        ) : null}
        <div className="absolute inset-0 bg-black/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.45),transparent_70%)]" />
        <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.45)]">
          {tx(c.hero.eyebrow) ? <p className="text-[12px] uppercase tracking-[0.6em]">{tx(c.hero.eyebrow)}</p> : null}
          <h1 className={`${serif} mt-5 max-w-[18ch] text-[clamp(34px,5.4vw,66px)] font-normal leading-[1.08]`}>{title}</h1>
          {tx(c.hero.lead) ? <p className="mt-4 max-w-[52ch] text-[15px]">{tx(c.hero.lead)}</p> : null}
          {show.portfolio ? (
            <a href="#portfolio" className={`${caps} mt-8 border-b border-white pb-1`}>
              {t("explore")}
            </a>
          ) : null}
        </div>
      </section>

      {/* Presentación */}
      {show.about && (intro || body) ? (
        <section id="about" className="mx-auto max-w-[760px] px-6 py-20 text-center sm:py-24">
          <p className={`${serif} text-[clamp(20px,2.5vw,27px)] leading-[1.55]`}>{intro || body}</p>
          {intro && body ? <p className="mx-auto mt-6 max-w-[60ch] text-[14px] leading-relaxed text-[var(--w-muted)]">{body}</p> : null}
          {c.about.stats.length ? (
            <div className="mt-10 flex justify-center gap-12">
              {c.about.stats.map((s, i) => (
                <div key={i}>
                  <div className={`${serif} text-[30px]`}>{s.value}</div>
                  <div className={`${caps} mt-1 text-[var(--w-muted)]`}>{tx(s.label)}</div>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Portafolio */}
      {show.portfolio ? (
        <section id="portfolio" className="px-2 pb-16 sm:px-3">
          {tx(c.portfolio.heading) ? <h2 className={`${serif} mb-6 text-center text-[30px]`}>{plain(tx(c.portfolio.heading))}</h2> : null}
          <PortfolioFilter
            sections={filterSections(view.portfolio)}
            allLabel={t("all")}
            max={16}
            tabsClass={`${caps} mx-auto mb-8 flex max-w-[900px] flex-wrap justify-center gap-x-7 gap-y-3 text-[var(--w-muted)]`}
            tabClass="transition hover:text-[var(--w-ink)]"
            activeClass="!text-[var(--w-accent)]"
            gridClass="columns-2 gap-3 md:columns-4 [&>img]:mb-3"
          />
          <div className="mt-10 text-center">
            <WLink href={links.portfolio} preview={preview} className={`${caps} tracking-[0.4em] text-[var(--w-muted)] hover:text-[var(--w-ink)]`}>
              {t("seePortfolio")}
            </WLink>
          </div>
        </section>
      ) : null}

      {/* Sesiones */}
      {show.sessions ? (
        <section id="sessions" className="border-t border-[var(--w-line)] px-5 py-20 sm:px-10">
          <div className="text-center">
            <p className={`${caps} text-[var(--w-muted)]`}>{t("sessionsEyebrow")}</p>
            <h2 className={`${serif} mt-3 text-[clamp(28px,3.4vw,40px)]`}>{plain(tx(c.sessions.heading) || t("sessionsHeading"))}</h2>
            {tx(c.sessions.lead) ? <p className="mx-auto mt-3 max-w-[56ch] text-[14px] text-[var(--w-muted)]">{tx(c.sessions.lead)}</p> : null}
          </div>
          <div className="mx-auto mt-12 grid max-w-[1200px] gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {view.sessions.slice(0, 6).map((s) => (
              <WLink key={s.slug} href={links.landing(s.slug)} preview={preview} className="group block">
                <WImg img={s.image} alt={s.title} className="aspect-[4/5] w-full transition duration-500 group-hover:opacity-90" />
                <h3 className={`${serif} mt-4 text-[22px]`}>{s.title}</h3>
                {s.summary ? <p className="mt-1 line-clamp-2 text-[13px] text-[var(--w-muted)]">{s.summary}</p> : null}
                {s.price ? <p className={`${caps} mt-3`}>{t("from", { price: s.price })}</p> : null}
              </WLink>
            ))}
          </div>
        </section>
      ) : null}

      {/* Testimonios */}
      {show.testimonials ? (
        <section className="bg-[var(--w-surface)] px-6 py-20 text-center">
          <p className={`${caps} text-[var(--w-muted)]`}>{plain(tx(c.testimonials.heading) || t("testimonialsHeading"))}</p>
          <div className="mx-auto mt-10 grid max-w-[1100px] gap-12 md:grid-cols-3">
            {testimonials.map((q, i) => (
              <figure key={i}>
                <blockquote className={`${serif} text-[18px] italic leading-relaxed`}>“{tx(q.quote)}”</blockquote>
                <figcaption className={`${caps} mt-5 text-[var(--w-muted)]`}>{q.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Preguntas */}
      {show.faq ? (
        <section className="mx-auto max-w-[760px] px-6 py-20">
          <h2 className={`${serif} text-center text-[clamp(26px,3vw,36px)]`}>{plain(tx(c.faq.heading) || t("faqHeading"))}</h2>
          <FaqList items={faq} tx={tx} className="mt-8 border-b border-[var(--w-line)]" itemClass="border-t border-[var(--w-line)]" />
        </section>
      ) : null}

      {/* Contacto */}
      {show.contact ? (
        <section id="contact" className="px-6 py-20 text-center">
          <h2 className={`${serif} mx-auto max-w-[20ch] text-[clamp(28px,4vw,46px)] leading-tight`}>
            {plain(tx(c.contact.heading) || t("contactHeading"))}
          </h2>
          <p className="mx-auto mt-4 max-w-[48ch] text-[14px] text-[var(--w-muted)]">{tx(c.contact.body) || t("contactBody")}</p>
          <WLink
            href={links.sessions}
            preview={preview}
            className={`${caps} mt-8 inline-block bg-[var(--w-accent)] px-8 py-4 text-[var(--w-on-accent)]`}
          >
            {t("bookSession")}
          </WLink>
          <WebsiteContactForm view={view} t={t} preview={preview} />
        </section>
      ) : null}

      <footer className="grid items-center gap-6 border-t border-[var(--w-line)] px-5 py-8 text-center sm:grid-cols-3 sm:px-8 sm:text-left">
        <span className={`${caps} flex justify-center gap-6 sm:justify-start`}>
          <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
          <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
        </span>
        <div className="text-center">
          <div className="text-[18px] font-medium uppercase tracking-[0.28em]">{studio.name}</div>
          <div className="mt-1 text-[12px] text-[var(--w-muted)]">
            © {year} {studio.name}. {t("rights")}
          </div>
        </div>
        {view.contacts.length ? (
          <div className="flex items-center justify-center gap-4 sm:justify-end">
            <span className={`${caps} text-[var(--w-muted)]`}>{t("followMe")}</span>
            {view.contacts.map((l) => (
              <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" aria-label={l.label}>
                <ContactIcon kind={l.kind} />
              </a>
            ))}
          </div>
        ) : (
          <span />
        )}
      </footer>
    </div>
  );
}
