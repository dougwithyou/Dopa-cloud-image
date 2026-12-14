import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { ContactIcon, Emph, FaqList, WBrand, WImg, WLink, WMenu, initials, plain, portfolioPhotos, siteData, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";

/**
 * Plantilla "Romántica": editorial de bodas. Portada con un título serif en
 * mayúsculas que mezcla cursiva, presentación con monograma, y los tipos de
 * trabajo como palabras gigantes con una foto en blanco y negro encima.
 */
export function RomanticaTemplate({ view, t, preview }: TemplateProps) {
  const { studio } = view;
  const { c, tx, hero, aboutImg, faq, testimonials, show } = siteData(view);
  const links = siteLinks(view);
  const serif = "font-[family-name:var(--font-w-serif)]";
  const caps = "text-[12px] font-semibold uppercase tracking-[0.16em]";
  const title = tx(c.hero.title) || studio.name;
  // Palabras gigantes: el título de sesiones ("Bodas · Retratos · Editorial") o los nombres de las sesiones.
  const heading = plain(tx(c.sessions.heading));
  const words = (heading.includes("·") ? heading.split("·") : view.sessions.map((s) => s.title)).map((w) => w.trim()).filter(Boolean).slice(0, 4);
  const photos = portfolioPhotos(view, 6);
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[var(--w-ink)]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-5 sm:px-10">
        <nav className="flex gap-5 text-[13px]">
          {show.about ? <a href="#about" className="hidden md:inline">{t("navAbout")}</a> : null}
          {show.portfolio ? <a href="#portfolio" className="hidden md:inline">{t("navPortfolio")}</a> : null}
          {show.sessions ? <a href="#sessions" className="hidden md:inline">{t("navSessions")}</a> : null}
        </nav>
        <WBrand view={view} preview={preview} />
        <div className="flex items-center justify-end gap-3 text-[13px] md:gap-5">
          <a href="#contact" className="hidden md:inline">{t("navContact")}</a>
          <span className="hidden uppercase tracking-[0.1em] text-[var(--w-ink)] md:inline">
            <LocaleSwitch />
          </span>
          <WLink href={links.sessions} preview={preview} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t("book")}
          </WLink>
          <WMenu view={view} t={t} preview={preview} show={{ about: show.about, sessions: show.sessions, portfolio: show.portfolio, contact: show.contact }} className="-mr-2" />
        </div>
      </header>

      {/* Portada */}
      <section className="relative mx-3 h-[80svh] min-h-[480px] overflow-hidden bg-[var(--w-surface)] sm:mx-6">
        <WImg img={hero[0] ?? null} alt={plain(title)} eager className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-black/35" />
        <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.35)]">
          <h1 className={`${serif} text-[clamp(48px,9vw,116px)] uppercase leading-[0.88]`}>
            <Emph value={title} emClass="normal-case italic" />
          </h1>
          {tx(c.hero.lead) ? <p className="mt-5 max-w-[46ch] text-[16px]">{tx(c.hero.lead)}</p> : null}
          {show.portfolio ? (
            <a href="#portfolio" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-white px-6 text-[14px]">
              {t("explore")}
            </a>
          ) : null}
        </div>
      </section>

      {/* Presentación */}
      {show.about ? (
        <section id="about" className="mx-auto grid max-w-[1040px] items-center gap-12 px-6 py-24 md:grid-cols-[1.1fr_1fr]">
          <div>
            <span className={`${serif} inline-flex h-14 w-14 items-center justify-center rounded-full border border-[var(--w-line)] text-[20px]`}>
              {initials(studio.name)}
            </span>
            <h2 className={`${serif} mt-6 text-[clamp(28px,3.4vw,40px)] leading-[1.12]`}>
              <Emph value={tx(c.about.heading) || t("aboutHeading", { studio: studio.name })} emClass="italic" />
            </h2>
            {tx(c.about.body) ? <p className="mt-5 max-w-[52ch] text-[14px] leading-relaxed text-[var(--w-muted)]">{tx(c.about.body)}</p> : null}
            {c.about.stats.length ? (
              <div className="mt-7 flex gap-10">
                {c.about.stats.map((s, i) => (
                  <div key={i}>
                    <div className={`${serif} text-[30px] leading-none`}>{s.value}</div>
                    <div className={`${caps} mt-1.5 text-[var(--w-muted)]`}>{tx(s.label)}</div>
                  </div>
                ))}
              </div>
            ) : null}
            <p className={`${serif} mt-8 text-[18px] italic text-[var(--w-muted)]`}>{studio.name}</p>
          </div>
          <WImg img={aboutImg ?? hero[1] ?? null} alt={studio.name} className="aspect-[4/5] w-full" />
        </section>
      ) : null}

      {/* Lo que hago */}
      {show.sessions ? (
        <section id="sessions" className="px-5 pb-24 sm:px-10">
          <p className={`${caps} text-center`}>{t("offerings")}</p>
          {words.length ? (
            <div className="relative mx-auto mt-8 max-w-[1000px] text-center">
              {words.map((w, i) => (
                <div key={i} className={`${serif} text-[clamp(34px,9.5vw,118px)] uppercase leading-[0.95]`}>
                  {w}
                </div>
              ))}
              {hero[1] || hero[0] ? (
                <WImg
                  img={hero[1] ?? hero[0]}
                  alt=""
                  className="absolute left-1/2 top-1/2 hidden aspect-[3/4] w-[24%] -translate-x-1/2 -translate-y-1/2 grayscale sm:block"
                />
              ) : null}
            </div>
          ) : null}
          {tx(c.sessions.lead) ? <p className="mx-auto mt-10 max-w-[52ch] text-center text-[14px] text-[var(--w-muted)]">{tx(c.sessions.lead)}</p> : null}
          <div className="mx-auto mt-14 grid max-w-[1100px] gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {view.sessions.slice(0, 6).map((s) => (
              <WLink key={s.slug} href={links.landing(s.slug)} preview={preview} className="group block text-center">
                <WImg img={s.image} alt={s.title} className="aspect-[4/5] w-full" />
                <h3 className={`${serif} mt-4 text-[24px]`}>{s.title}</h3>
                {s.price ? <p className={`${caps} mt-2 text-[var(--w-muted)]`}>{t("from", { price: s.price })}</p> : null}
              </WLink>
            ))}
          </div>
        </section>
      ) : null}

      {/* Portafolio */}
      {show.portfolio ? (
        <section id="portfolio" className="bg-[var(--w-surface)] px-5 py-20 sm:px-10">
          <h2 className={`${serif} text-center text-[clamp(32px,4.4vw,52px)]`}>
            <Emph value={tx(c.portfolio.heading) || t("portfolioHeading")} emClass="italic" />
          </h2>
          <div className="mx-auto mt-10 grid max-w-[1100px] grid-cols-2 gap-3 md:grid-cols-3">
            {photos.map((p) => (
              <WImg key={p.id} img={{ src: p.src, position: "50% 40%" }} alt={p.section} className="aspect-[3/4] w-full" />
            ))}
          </div>
          <div className="mt-10 text-center">
            <WLink href={links.portfolio} preview={preview} className={`${caps} border-b border-current pb-1`}>
              {t("seePortfolio")}
            </WLink>
          </div>
        </section>
      ) : null}

      {show.testimonials ? (
        <section className="mx-auto max-w-[860px] px-6 py-24 text-center">
          <blockquote className={`${serif} text-[clamp(24px,3vw,36px)] italic leading-snug`}>“{tx(testimonials[0].quote)}”</blockquote>
          <p className={`${caps} mt-6 text-[var(--w-muted)]`}>{testimonials[0].name}</p>
          {testimonials.length > 1 ? (
            <div className="mt-14 grid gap-10 text-left md:grid-cols-2">
              {testimonials.slice(1).map((q, i) => (
                <figure key={i}>
                  <blockquote className="text-[14px] leading-relaxed text-[var(--w-muted)]">“{tx(q.quote)}”</blockquote>
                  <figcaption className={`${caps} mt-3`}>{q.name}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {show.faq ? (
        <section className="mx-auto max-w-[760px] px-6 pb-20">
          <h2 className={`${serif} text-center text-[clamp(28px,3vw,40px)]`}>
            <Emph value={tx(c.faq.heading) || t("faqHeading")} emClass="italic" />
          </h2>
          <FaqList items={faq} tx={tx} className="mt-8" itemClass="border-b border-[var(--w-line)]" qClass={`${serif} text-[20px]`} aClass="pb-5 text-[14px] leading-relaxed text-[var(--w-muted)]" />
        </section>
      ) : null}

      {show.contact ? (
        <section id="contact" className="bg-[var(--w-dark)] px-6 py-24 text-center text-[var(--w-on-dark)]">
          <h2 className={`${serif} mx-auto max-w-[16ch] text-[clamp(36px,6vw,76px)] uppercase leading-[0.95]`}>
            <Emph value={tx(c.contact.heading) || t("contactHeading")} emClass="normal-case italic" />
          </h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-[14px] opacity-80">{tx(c.contact.body) || t("contactBody")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <WLink href={links.sessions} preview={preview} className={`${caps} bg-[var(--w-on-dark)] px-7 py-3.5 text-[var(--w-dark)]`}>
              {t("bookSession")}
            </WLink>
            {view.contacts.map((l) => (
              <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" aria-label={l.label} className="inline-flex h-12 w-12 items-center justify-center border border-current/40">
                <ContactIcon kind={l.kind} />
              </a>
            ))}
          </div>
          <WebsiteContactForm view={view} t={t} preview={preview} tone="dark" />
        </section>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-3 px-5 py-6 text-[12px] text-[var(--w-muted)] sm:px-10">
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
