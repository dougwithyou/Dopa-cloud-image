import { Fragment } from "react";
import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { pickBi } from "@/lib/website/content";
import { ContactIcon, WBrand, WImg, WMenu, WLink, plain, portfolioPhotos, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";

/** Primera oración en tinta y el resto en gris, como un titular editorial. */
function SplitHeading({ value }: { value: string }) {
  const m = plain(value).match(/^(.+?[.!?])(\s+[\s\S]+)$/);
  if (!m) return <>{plain(value)}</>;
  return (
    <>
      {m[1]}
      <span className="text-[var(--w-muted)]">{m[2]}</span>
    </>
  );
}

/**
 * Plantilla "Documental": blanca y silenciosa. Titular centrado con fotos en
 * pastilla entre las palabras, retrato ovalado, cifras con etiquetas en
 * mono y tres tarjetas de sesiones.
 */
export function DocumentalTemplate({ view, t, preview }: TemplateProps) {
  const { content: c, locale: loc, studio } = view;
  const links = siteLinks(view);
  const hero = c.hero.images.map((i) => view.image(i)).filter((v) => v !== null);
  const title = plain(pickBi(loc, c.hero.title) || studio.name);
  const lead = pickBi(loc, c.hero.lead);
  const eyebrow = pickBi(loc, c.hero.eyebrow);
  const aboutImg = view.image(c.about.image);
  const photos = portfolioPhotos(view, 9);
  const showAbout = c.about.show;
  const showSessions = c.sessions.show && view.sessions.length > 0;
  const showPortfolio = c.portfolio.show && photos.length > 0;
  const showTestimonials = c.testimonials.show && c.testimonials.items.length > 0;
  const mono = "font-[family-name:var(--font-w-mono)] text-[12px] uppercase tracking-[0.12em]";
  const tag = "inline-flex rounded-full border border-[var(--w-line)] px-2.5 py-1 text-[12px]";

  // Fotos en pastilla repartidas entre las palabras del titular.
  const words = title.split(/\s+/).filter(Boolean);
  const slots = new Map<number, number>();
  hero.forEach((_, k) => {
    const at = Math.round(((k + 1) * words.length) / (hero.length + 1)) - 1;
    if (at >= 0 && at < words.length - 1 && !slots.has(at)) slots.set(at, k);
  });

  return (
    <div className="min-h-screen bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[var(--w-ink)]">
      <header className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <WBrand view={view} preview={preview} />
        <nav className="flex items-center gap-3 text-[13px] md:gap-5">
          {showAbout ? <a href="#about" className="hidden hover:text-[var(--w-muted)] md:inline">{t("navAbout")}</a> : null}
          {showSessions ? <a href="#sessions" className="hidden hover:text-[var(--w-muted)] md:inline">{t("navSessions")}</a> : null}
          {showPortfolio ? <a href="#portfolio" className="hidden hover:text-[var(--w-muted)] md:inline">{t("navPortfolio")}</a> : null}
          <span className="hidden text-[12px] uppercase tracking-[0.1em] text-[var(--w-muted)] md:inline">
            <LocaleSwitch />
          </span>
          <WLink href={links.sessions} preview={preview} className="rounded-full bg-[var(--w-accent)] px-4 py-2.5 font-medium text-[var(--w-on-accent)]">
            {t("book")}
          </WLink>
          <WMenu view={view} t={t} preview={preview} show={{ about: showAbout, sessions: showSessions, portfolio: showPortfolio, contact: c.contact.show }} className="-mr-2" />
        </nav>
      </header>

      {/* Titular */}
      <section className="mx-auto max-w-[1100px] px-5 pb-20 pt-16 text-center sm:px-8 sm:pt-24">
        {eyebrow ? (
          <p className={`${mono} inline-flex items-center gap-2 text-[var(--w-muted)]`}>
            <span className="h-1.5 w-1.5 rounded-full bg-[#3fa46a]" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-5 text-[clamp(32px,5.6vw,68px)] font-normal leading-[1.12] tracking-[-0.03em]">
          {words.map((w, i) => (
            <Fragment key={i}>
              {w}{" "}
              {slots.has(i) ? (
                <WImg
                  img={hero[slots.get(i)!]}
                  alt=""
                  eager
                  className="mx-[0.06em] hidden h-[0.78em] sm:inline-block w-[1.6em] -translate-y-[0.06em] rounded-full align-middle grayscale-[0.15]"
                />
              ) : null}
              {slots.has(i) ? <span className="hidden sm:inline"> </span> : null}
            </Fragment>
          ))}
        </h1>
        {lead ? <p className="mx-auto mt-6 max-w-[54ch] text-[15px] leading-relaxed text-[var(--w-muted)]">{lead}</p> : null}
        <div className="mt-8 flex flex-wrap justify-center gap-2.5 text-[13px]">
          <WLink href={links.sessions} preview={preview} className="rounded-full bg-[var(--w-accent)] px-5 py-2.5 font-medium text-[var(--w-on-accent)]">
            {t("bookSession")}
          </WLink>
          {showPortfolio ? (
            <a href="#portfolio" className="rounded-full border border-[var(--w-ink)]/25 px-5 py-2.5">
              {t("seePortfolio")}
            </a>
          ) : null}
        </div>
      </section>

      {/* Sobre mí */}
      {showAbout ? (
        <section id="about" className="mx-auto grid max-w-[1100px] items-center gap-10 px-5 py-16 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <WImg img={aboutImg ?? hero[0] ?? null} alt={studio.name} className="mx-auto aspect-[3/4] w-full max-w-[360px] rounded-[999px]" />
          <div>
            <span className={tag}>{t("aboutEyebrow")}</span>
            <h2 className="mt-5 text-[clamp(28px,3.8vw,46px)] font-normal leading-[1.12] tracking-[-0.025em]">
              <SplitHeading value={pickBi(loc, c.about.heading) || t("aboutHeading", { studio: studio.name })} />
            </h2>
            {pickBi(loc, c.about.body) ? (
              <p className="mt-5 max-w-[60ch] whitespace-pre-line text-[14px] leading-relaxed text-[var(--w-muted)]">{pickBi(loc, c.about.body)}</p>
            ) : null}
            {c.about.stats.length ? (
              <div className="mt-7 flex flex-wrap gap-10 border-t border-[var(--w-line)] pt-6">
                {c.about.stats.map((s, i) => (
                  <div key={i}>
                    <div className="text-[34px] font-light leading-none tracking-[-0.03em]">{s.value}</div>
                    <div className={`${mono} mt-2 text-[var(--w-muted)]`}>{pickBi(loc, s.label)}</div>
                  </div>
                ))}
              </div>
            ) : null}
            {showSessions ? (
              <a href="#sessions" className={`${mono} mt-7 inline-block underline underline-offset-4`}>
                {t("seeSessions")} →
              </a>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Sesiones */}
      {showSessions ? (
        <section id="sessions" className="mx-auto max-w-[1200px] px-5 py-16 text-center sm:px-8">
          <span className={tag}>{t("sessionsEyebrow")}</span>
          <h2 className="mt-4 text-[clamp(28px,3.8vw,44px)] font-normal tracking-[-0.025em]">
            {plain(pickBi(loc, c.sessions.heading) || t("sessionsHeading"))}
          </h2>
          {pickBi(loc, c.sessions.lead) ? <p className="mx-auto mt-3 max-w-[56ch] text-[14px] text-[var(--w-muted)]">{pickBi(loc, c.sessions.lead)}</p> : null}
          <div className="mt-10 grid gap-5 text-left sm:grid-cols-2 lg:grid-cols-3">
            {view.sessions.slice(0, 6).map((s) => (
              <WLink key={s.slug} href={links.landing(s.slug)} preview={preview} className="group block">
                <div className="overflow-hidden rounded-[18px]">
                  <WImg img={s.image} alt={s.title} className="aspect-[4/5] w-full transition duration-700 group-hover:scale-[1.03]" />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <h3 className="text-[19px] font-normal tracking-[-0.01em]">{s.title}</h3>
                  {s.price ? <span className={`${mono} shrink-0 text-[var(--w-muted)]`}>{t("from", { price: s.price })}</span> : null}
                </div>
                {s.summary ? <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--w-muted)]">{s.summary}</p> : null}
              </WLink>
            ))}
          </div>
        </section>
      ) : null}

      {/* Portafolio */}
      {showPortfolio ? (
        <section id="portfolio" className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className={tag}>{t("portfolioEyebrow")}</span>
              <h2 className="mt-4 text-[clamp(28px,3.8vw,44px)] font-normal tracking-[-0.025em]">
                {plain(pickBi(loc, c.portfolio.heading) || t("portfolioHeading"))}
              </h2>
              {pickBi(loc, c.portfolio.lead) ? <p className="mt-2 max-w-[56ch] text-[14px] text-[var(--w-muted)]">{pickBi(loc, c.portfolio.lead)}</p> : null}
            </div>
            <WLink href={links.portfolio} preview={preview} className={`${mono} underline underline-offset-4`}>
              {t("seePortfolio")} →
            </WLink>
          </div>
          <div className="mt-8 columns-2 gap-3 sm:columns-3 [&>*]:mb-3">
            {photos.map((p) => (
              <WImg key={p.id} img={{ src: p.src, position: "50% 50%" }} alt={p.section} className="w-full rounded-[14px]" />
            ))}
          </div>
        </section>
      ) : null}

      {/* Testimonios */}
      {showTestimonials ? (
        <section className="mx-auto max-w-[900px] px-5 py-16 text-center sm:px-8">
          <span className={tag}>{t("testimonialsEyebrow")}</span>
          <div className="mt-8 space-y-12">
            {c.testimonials.items.map((q, i) => (
              <figure key={i}>
                <blockquote className="text-[clamp(20px,2.6vw,28px)] font-light leading-[1.35] tracking-[-0.015em]">“{pickBi(loc, q.quote)}”</blockquote>
                <figcaption className={`${mono} mt-4 text-[var(--w-muted)]`}>{q.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Contacto */}
      {c.contact.show ? (
        <section id="contact" className="mx-auto max-w-[1100px] px-5 pb-16 pt-10 sm:px-8">
          <div className="rounded-[28px] bg-[var(--w-surface)] px-6 py-14 text-center sm:px-12">
            <span className={`${mono} text-[var(--w-muted)]`}>{t("contactEyebrow")}</span>
            <h2 className="mx-auto mt-4 max-w-[20ch] text-[clamp(30px,4.5vw,54px)] font-normal leading-[1.08] tracking-[-0.03em]">
              {plain(pickBi(loc, c.contact.heading) || t("contactHeading"))}
            </h2>
            <p className="mx-auto mt-4 max-w-[48ch] text-[14px] text-[var(--w-muted)]">{pickBi(loc, c.contact.body) || t("contactBody")}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-2.5 text-[13px]">
              <WLink href={links.sessions} preview={preview} className="rounded-full bg-[var(--w-accent)] px-5 py-2.5 font-medium text-[var(--w-on-accent)]">
                {t("bookSession")}
              </WLink>
              {view.contacts.map((l) => (
                <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[var(--w-ink)]/20 px-4 py-2.5">
                  <ContactIcon kind={l.kind} /> {l.label}
                </a>
              ))}
            </div>
          </div>
          <WebsiteContactForm view={view} t={t} preview={preview} />
        </section>
      ) : null}

      <footer className={`${mono} mx-auto flex max-w-[1200px] flex-wrap justify-between gap-3 border-t border-[var(--w-line)] px-5 py-7 text-[var(--w-muted)] sm:px-8`}>
        <span>
          © {new Date().getFullYear()} {studio.name}
        </span>
        <span className="flex gap-5">
          <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
          <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
        </span>
      </footer>
    </div>
  );
}
