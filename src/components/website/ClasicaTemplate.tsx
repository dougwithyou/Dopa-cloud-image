import { StudioBrand } from "@/components/studio-brand";
import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { ContactIcon, FaqList, WImg, WLink, plain, portfolioPhotos, filterSections, siteData, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";
import { PortfolioFilter } from "./PortfolioFilter";

/**
 * Plantilla "Clásica": serif sereno. Portada con el título sobre el cielo de
 * la foto, franja con los tipos de fotografía, saludo centrado con cifras,
 * tres fotos y "Mis trabajos" con pestañas por carpeta.
 */
export function ClasicaTemplate({ view, t, preview }: TemplateProps) {
  const { studio } = view;
  const { c, tx, hero, aboutImg, faq, testimonials, show } = siteData(view);
  const links = siteLinks(view);
  const serif = "font-[family-name:var(--font-w-text-serif)]";
  const title = plain(tx(c.hero.title) || studio.name);
  const sections = view.portfolio.filter((s) => s.photos.length);
  const band = sections.length ? sections.map((s) => ({ key: s.id, label: s.title, href: links.portfolioSection(s.slug) })) : view.sessions.map((s) => ({ key: s.slug, label: s.title, href: links.landing(s.slug) }));
  const strip = [hero[1], hero[2], aboutImg].filter((v) => v != null);
  const extra = portfolioPhotos(view, 3).map((p) => ({ src: p.src, position: "50% 50%" }));
  const row = [...strip, ...extra].slice(0, 3);
  const big = view.portfolio.find((s) => s.photos.length)?.photos[0];
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[var(--w-ink)]">
      {/* Portada */}
      <section className="relative flex min-h-[86svh] flex-col overflow-hidden bg-[var(--w-surface)]">
        <WImg img={hero[0] ? { ...hero[0] } : null} alt={title} eager className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[var(--w-bg)] via-[var(--w-bg)]/75 to-transparent" />
        <header className="relative flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <StudioBrand brand={{ name: studio.name, logoUrl: studio.logoUrl }} size="sm" />
          <nav className="hidden items-center gap-3 text-[12px] text-[var(--w-ink)]/80 md:flex">
            {show.about ? <a href="#about">{t("navAbout")}</a> : null}
            {show.portfolio ? (
              <>
                <span aria-hidden>—</span>
                <a href="#portfolio">{t("navPortfolio")}</a>
              </>
            ) : null}
            {show.sessions ? (
              <>
                <span aria-hidden>—</span>
                <a href="#sessions">{t("navSessions")}</a>
              </>
            ) : null}
          </nav>
          <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--w-muted)]">
            <LocaleSwitch />
          </span>
        </header>
        <div className="relative mx-auto max-w-[760px] px-6 pt-10 text-center sm:pt-14">
          <h1 className={`${serif} text-[clamp(30px,4.4vw,50px)] font-normal leading-[1.15]`}>{title}</h1>
          {tx(c.hero.lead) ? <p className="mx-auto mt-4 max-w-[52ch] text-[14px] text-[var(--w-ink)]/70">{tx(c.hero.lead)}</p> : null}
          <WLink
            href={show.portfolio ? links.portfolio : links.sessions}
            preview={preview}
            className="mt-7 inline-block border border-[var(--w-accent)] px-6 py-2.5 text-[13px] font-medium text-[var(--w-accent)] transition hover:bg-[var(--w-accent)] hover:text-[var(--w-on-accent)]"
          >
            {show.portfolio ? t("seePortfolio") : t("bookSession")}
          </WLink>
        </div>
      </section>

      {/* Franja con los tipos de fotografía */}
      {band.length ? (
        <nav className="flex flex-wrap justify-around gap-x-6 gap-y-2 bg-[var(--w-dark)] px-5 py-4 text-[14px] text-[var(--w-on-dark)]">
          {band.slice(0, 5).map((b) => (
            <WLink key={b.key} href={b.href} preview={preview} className="opacity-90 hover:opacity-100">
              {b.label}
            </WLink>
          ))}
        </nav>
      ) : null}

      {/* Saludo */}
      {show.about ? (
        <section id="about" className="mx-auto max-w-[680px] px-6 py-20 text-center">
          <h2 className={`${serif} text-[clamp(26px,3vw,34px)]`}>{plain(tx(c.about.heading) || t("aboutHeading", { studio: studio.name }))}</h2>
          {tx(c.about.body) ? <p className="mt-4 text-[14px] leading-relaxed text-[var(--w-muted)]">{tx(c.about.body)}</p> : null}
          {c.about.stats.length ? (
            <div className="mt-8 flex justify-center gap-10">
              {c.about.stats.map((s, i) => (
                <div key={i}>
                  <div className={`${serif} text-[24px] text-[var(--w-accent)]`}>{s.value}</div>
                  <div className="text-[12px] text-[var(--w-muted)]">{tx(s.label)}</div>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {row.length ? (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {row.map((img, i) => (
            <WImg key={i} img={img} alt="" className="aspect-[6/5] w-full" />
          ))}
        </div>
      ) : null}

      {/* Mis trabajos */}
      {show.portfolio ? (
        <section id="portfolio" className="mt-16 grid md:grid-cols-[2fr_3fr]">
          <WImg img={big ? { src: big.previewUrl, position: "50% 40%" } : null} alt="" className="hidden h-full min-h-[560px] w-full md:block" />
          <div className="px-5 py-10 sm:px-10">
            <h2 className={`${serif} text-[clamp(26px,3vw,34px)]`}>{plain(tx(c.portfolio.heading) || t("myWork"))}</h2>
            {tx(c.portfolio.lead) ? <p className="mt-2 text-[14px] text-[var(--w-muted)]">{tx(c.portfolio.lead)}</p> : null}
            <PortfolioFilter
              sections={filterSections(view.portfolio)}
              allLabel={t("all")}
              max={10}
              tabsClass="mt-5 mb-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-[var(--w-muted)]"
              tabClass="border-b border-transparent pb-1 transition hover:text-[var(--w-ink)]"
              activeClass="!border-[var(--w-accent)] !text-[var(--w-accent)]"
              gridClass="columns-2 gap-3 [&>img]:mb-3"
            />
            <WLink href={links.portfolio} preview={preview} className="mt-4 inline-block text-[13px] text-[var(--w-accent)] underline underline-offset-4">
              {t("seePortfolio")} →
            </WLink>
          </div>
        </section>
      ) : null}

      {/* Sesiones */}
      {show.sessions ? (
        <section id="sessions" className="px-5 py-20 sm:px-10">
          <h2 className={`${serif} text-center text-[clamp(26px,3vw,34px)]`}>{plain(tx(c.sessions.heading) || t("sessionsHeading"))}</h2>
          {tx(c.sessions.lead) ? <p className="mx-auto mt-2 max-w-[56ch] text-center text-[14px] text-[var(--w-muted)]">{tx(c.sessions.lead)}</p> : null}
          <div className="mx-auto mt-10 grid max-w-[1100px] gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {view.sessions.slice(0, 6).map((s) => (
              <WLink key={s.slug} href={links.landing(s.slug)} preview={preview} className="group block bg-[var(--w-surface)]">
                <WImg img={s.image} alt={s.title} className="aspect-[4/3] w-full" />
                <div className="p-5">
                  <h3 className={`${serif} text-[21px]`}>{s.title}</h3>
                  {s.summary ? <p className="mt-1 line-clamp-2 text-[13px] text-[var(--w-muted)]">{s.summary}</p> : null}
                  {s.price ? <p className="mt-3 text-[13px] font-medium text-[var(--w-accent)]">{t("from", { price: s.price })}</p> : null}
                </div>
              </WLink>
            ))}
          </div>
        </section>
      ) : null}

      {show.testimonials ? (
        <section className="bg-[var(--w-surface)] px-6 py-16">
          <h2 className={`${serif} text-center text-[28px]`}>{plain(tx(c.testimonials.heading) || t("testimonialsHeading"))}</h2>
          <div className="mx-auto mt-8 grid max-w-[1000px] gap-8 md:grid-cols-3">
            {testimonials.map((q, i) => (
              <figure key={i} className="text-center">
                <blockquote className={`${serif} text-[17px] italic leading-relaxed`}>“{tx(q.quote)}”</blockquote>
                <figcaption className="mt-3 text-[12px] text-[var(--w-accent)]">{q.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {show.faq ? (
        <section className="mx-auto max-w-[720px] px-6 py-16">
          <h2 className={`${serif} text-center text-[28px]`}>{plain(tx(c.faq.heading) || t("faqHeading"))}</h2>
          <FaqList items={faq} tx={tx} className="mt-6" itemClass="border-b border-[var(--w-line)]" qClass="text-[15px]" aClass="pb-4 text-[13px] leading-relaxed text-[var(--w-muted)]" />
        </section>
      ) : null}

      {show.contact ? (
        <section id="contact" className="px-6 py-16 text-center">
          <h2 className={`${serif} text-[clamp(26px,3.4vw,38px)]`}>{plain(tx(c.contact.heading) || t("contactHeading"))}</h2>
          <p className="mx-auto mt-3 max-w-[48ch] text-[14px] text-[var(--w-muted)]">{tx(c.contact.body) || t("contactBody")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <WLink href={links.sessions} preview={preview} className="border border-[var(--w-accent)] bg-[var(--w-accent)] px-6 py-2.5 text-[13px] font-medium text-[var(--w-on-accent)]">
              {t("bookSession")}
            </WLink>
            {view.contacts.map((l) => (
              <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-[var(--w-line)] px-4 py-2.5 text-[13px]">
                <ContactIcon kind={l.kind} /> {l.label}
              </a>
            ))}
          </div>
          <WebsiteContactForm view={view} t={t} preview={preview} />
        </section>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--w-line)] px-5 py-6 text-[12px] text-[var(--w-muted)] sm:px-8">
        <span>
          © {year} {studio.name}. {t("rights")}
        </span>
        <span className="flex gap-4">
          <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
          <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
        </span>
      </footer>
    </div>
  );
}
