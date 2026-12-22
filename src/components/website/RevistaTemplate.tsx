import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { pickBi } from "@/lib/website/content";
import {
  ContactIcon,
  Emph,
  FaqList,
  WBrand,
  WImg,
  WLink,
  WMenu,
  WebsiteContactForm,
  plain,
  portfolioPhotos,
  siteData,
  siteLinks,
  type TemplateProps,
} from "./shared";
import { GalleryRail } from "./GalleryRail";

/**
 * Plantilla "Revista" (de la página de Hi Dopa Studio): papel gris claro con
 * líneas finas, serif fina en los títulos y cursiva de firma. Portada en dos
 * columnas, cinta de palabras en cursiva, intro en tres columnas, sesiones en
 * columnas, galería deslizable, cierre con pasos y pie con firma.
 */
export function RevistaTemplate({ view, t, preview }: TemplateProps) {
  const { c, tx, hero, aboutImg, faq, testimonials, show } = siteData(view);
  const { studio } = view;
  const links = siteLinks(view);
  const es = view.locale === "es";
  const title = pickBi(view.locale, c.hero.title) || studio.name;
  const lead = tx(c.hero.lead);
  const eyebrow = tx(c.hero.eyebrow);
  const photos = portfolioPhotos(view, 10);
  const words = [...new Set([...view.sessions.map((s) => s.title), ...view.portfolio.filter((s) => s.photos.length).map((s) => s.title)])].slice(0, 8);

  const pad = "px-[clamp(20px,2.6vw,36px)]";
  const kicker = "text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--w-muted)]";
  const serif = "font-[family-name:var(--font-w-display)] font-light";
  const btn =
    "inline-flex min-h-[46px] items-center justify-center gap-2 bg-[var(--w-accent)] px-6 text-[12px] font-medium uppercase tracking-[0.18em] text-[var(--w-on-accent)] transition hover:opacity-85";
  const ghost =
    "inline-flex min-h-[46px] items-center justify-center gap-2 border border-[var(--w-ink)] px-6 text-[12px] font-medium uppercase tracking-[0.18em] transition hover:bg-[var(--w-ink)] hover:text-[var(--w-bg)]";
  const hair = "border-[var(--w-line)]";
  const steps = es
    ? ["Eliges tu sesión y la fecha en línea.", "Te ayudo con el lugar, la ropa y la hora de luz.", "Recibes tus fotos en una galería privada."]
    : ["Pick your session and date online.", "I help with the place, the outfits and the light.", "You get your photos in a private gallery."];

  return (
    <div className="min-h-screen bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[15px] leading-[1.6] text-[var(--w-ink)]">
      <div className={`mx-auto max-w-[1240px] border-x ${hair}`}>
        <header className={`sticky top-0 z-20 flex h-[64px] items-center justify-between gap-4 border-b ${hair} bg-[var(--w-bg)]/95 ${pad} backdrop-blur`}>
          <WBrand view={view} preview={preview} />
          <nav className="hidden gap-7 text-[12px] uppercase tracking-[0.18em] md:flex">
            {show.about ? <a href="#about" className="hover:text-[var(--w-muted)]">{t("navAbout")}</a> : null}
            {show.sessions ? <a href="#sessions" className="hover:text-[var(--w-muted)]">{t("navSessions")}</a> : null}
            {show.portfolio ? <a href="#portfolio" className="hover:text-[var(--w-muted)]">{t("navPortfolio")}</a> : null}
            {show.contact ? <a href="#contact" className="hover:text-[var(--w-muted)]">{t("navContact")}</a> : null}
          </nav>
          <div className="flex items-center gap-4">
            <span className="hidden text-[12px] uppercase tracking-[0.18em] text-[var(--w-muted)] md:inline">
              <LocaleSwitch />
            </span>
            <WLink href={links.sessions} preview={preview} className="hidden border-b border-current pb-0.5 text-[12px] uppercase tracking-[0.18em] sm:inline">
              {t("book")}
            </WLink>
            <WMenu view={view} t={t} preview={preview} show={{ about: show.about, sessions: show.sessions, portfolio: show.portfolio, contact: show.contact }} className="-mr-2" />
          </div>
        </header>

        {/* Portada: foto y texto */}
        <section className={`grid border-b ${hair} md:grid-cols-2`}>
          <div className={`relative overflow-hidden border-b ${hair} md:border-b-0 md:border-r`}>
            <WImg img={hero[0] ?? null} alt={studio.name} eager className="aspect-[4/5] h-full w-full motion-safe:animate-[w-zoom_2.4s_cubic-bezier(0.2,0.7,0.1,1)_both] md:aspect-auto md:min-h-[640px]" />
          </div>
          <div className={`flex flex-col justify-between gap-10 ${pad} py-[clamp(36px,5vw,64px)]`}>
            {eyebrow ? <p className={kicker}>{eyebrow}</p> : <span />}
            <div>
              <h1 className={`${serif} text-[clamp(48px,6.6vw,96px)] leading-[0.98] tracking-[-0.02em]`}>
                <Emph value={title} emClass="italic" />
              </h1>
              {lead ? <p className="mt-6 max-w-[40ch] text-[16px] text-[var(--w-muted)]">{lead}</p> : null}
              <div className="mt-8 flex flex-wrap gap-3">
                <WLink href={links.sessions} preview={preview} className={btn}>
                  {t("bookSession")}
                </WLink>
                {show.portfolio ? (
                  <a href="#portfolio" className={ghost}>
                    {t("seePortfolio")}
                  </a>
                ) : null}
              </div>
            </div>
            {hero[1] ? (
              <div className="flex items-end gap-4">
                <WImg img={hero[1]} alt="" className="aspect-[4/3] w-[42%] max-w-[220px]" />
                <span className="font-[family-name:var(--font-w-script)] text-[34px] leading-none">{studio.name}</span>
              </div>
            ) : null}
          </div>
        </section>

        {/* Cinta de palabras en cursiva */}
        {words.length >= 2 ? (
          <div className={`w-marquee overflow-hidden border-b ${hair} py-4`} aria-label={words.join(", ")}>
            <div className="w-track is-slow" aria-hidden>
              {[0, 1].map((rep) =>
                [...words, ...words].map((w, i) => (
                  <span key={`${rep}-${i}`} className={`${serif} flex items-center whitespace-nowrap px-6 text-[clamp(24px,3vw,38px)] italic`}>
                    {w}
                    <span className="ml-12 text-[14px] not-italic text-[var(--w-muted)]">✦</span>
                  </span>
                )),
              )}
            </div>
          </div>
        ) : null}

        {/* Intro en tres columnas */}
        {show.about ? (
          <section id="about" className={`grid border-b ${hair} md:grid-cols-[1fr_1.6fr_1fr]`}>
            <div className={`flex flex-col justify-between gap-8 border-b ${hair} ${pad} py-10 md:border-b-0 md:border-r`}>
              <p className={kicker}>{t("aboutEyebrow")}</p>
              {c.about.stats.length ? (
                <dl className="space-y-6">
                  {c.about.stats.map((s, i) => (
                    <div key={i} className={i ? `border-t ${hair} pt-5` : ""}>
                      <dt className={`${serif} w-hf text-[44px] leading-none`}>{s.value}</dt>
                      <dd className="mt-1.5 text-[12px] uppercase tracking-[0.18em] text-[var(--w-muted)]">{tx(s.label)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
            <div className={`flex flex-col items-center justify-center border-b ${hair} ${pad} py-14 text-center md:border-b-0 md:border-r`}>
              <h2 className={`${serif} max-w-[22ch] text-[clamp(30px,3.4vw,46px)] leading-[1.12]`}>
                <Emph value={tx(c.about.heading) || t("aboutHeading", { studio: studio.name })} emClass="italic" />
              </h2>
              {tx(c.about.body) ? <p className="mt-6 max-w-[48ch] whitespace-pre-line text-[var(--w-muted)]">{tx(c.about.body)}</p> : null}
              <span className="mt-8 font-[family-name:var(--font-w-script)] text-[40px] leading-none">{studio.name}</span>
            </div>
            <div className="p-[clamp(20px,2.6vw,36px)]">
              <WImg img={aboutImg ?? hero[2] ?? hero[0] ?? null} alt={studio.name} className="aspect-[3/4] h-full w-full" />
            </div>
          </section>
        ) : null}

        {/* Sesiones en columnas */}
        {show.sessions ? (
          <section id="sessions" className={`border-b ${hair}`}>
            <div className={`flex flex-wrap items-end justify-between gap-6 border-b ${hair} ${pad} py-10`}>
              <div>
                <p className={kicker}>{t("sessionsEyebrow")}</p>
                <h2 className={`${serif} mt-3 text-[clamp(36px,4.4vw,60px)] leading-none`}>{plain(tx(c.sessions.heading) || t("sessionsHeading"))}</h2>
              </div>
              {tx(c.sessions.lead) ? <p className="max-w-[44ch] text-[var(--w-muted)]">{tx(c.sessions.lead)}</p> : null}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3">
              {view.sessions.slice(0, 6).map((s, i) => (
                <WLink
                  key={s.slug}
                  href={links.landing(s.slug)}
                  preview={preview}
                  className={`group flex flex-col gap-4 border-b ${hair} ${pad} py-8 sm:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r`}
                >
                  <span className="text-[12px] tracking-[0.18em] text-[var(--w-muted)]">{String(i + 1).padStart(2, "0")}</span>
                  <div className="overflow-hidden">
                    <WImg img={s.image} alt={s.title} className="aspect-[4/5] w-full transition duration-1000 group-hover:scale-[1.04]" />
                  </div>
                  <h3 className={`${serif} text-[30px] leading-tight`}>{s.title}</h3>
                  {s.summary ? <p className="text-[14px] text-[var(--w-muted)]">{s.summary}</p> : null}
                  <span className="mt-auto flex items-center justify-between border-t border-[var(--w-line)] pt-3 text-[12px] uppercase tracking-[0.18em]">
                    {s.price ? t("from", { price: s.price }) : t("book")}
                    <span aria-hidden className="transition group-hover:translate-x-1">→</span>
                  </span>
                </WLink>
              ))}
            </div>
          </section>
        ) : null}

        {/* Galería deslizable */}
        {show.portfolio && photos.length ? (
          <section id="portfolio" className={`border-b ${hair} py-10`}>
            <GalleryRail
              photos={photos.map((p) => ({ id: p.id, src: p.src, title: p.section }))}
              labels={{ prev: es ? "Anterior" : "Previous", next: es ? "Siguiente" : "Next", gallery: t("navPortfolio") }}
              heading={
                <div>
                  <p className={kicker}>{t("portfolioEyebrow")}</p>
                  <h2 className={`${serif} mt-3 text-[clamp(36px,4.4vw,60px)] leading-none`}>{plain(tx(c.portfolio.heading) || t("portfolioHeading"))}</h2>
                </div>
              }
            />
            <div className={`${pad} mt-6`}>
              <WLink href={links.portfolio} preview={preview} className="border-b border-current pb-0.5 text-[12px] uppercase tracking-[0.18em]">
                {t("seePortfolio")} →
              </WLink>
            </div>
          </section>
        ) : null}

        {/* Testimonios */}
        {show.testimonials ? (
          <section className={`grid border-b ${hair} ${["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3"][Math.min(testimonials.length, 3)]}`}>
            {testimonials.slice(0, 3).map((q, i) => (
              <figure key={i} className={`flex flex-col justify-between gap-6 border-b ${hair} ${pad} py-12 md:border-b-0 md:[&:not(:last-child)]:border-r`}>
                <blockquote className={`${serif} text-[clamp(22px,2.2vw,28px)] italic leading-[1.3]`}>“{tx(q.quote)}”</blockquote>
                <figcaption className={kicker}>{q.name}</figcaption>
              </figure>
            ))}
          </section>
        ) : null}

        {/* Cierre: contacto y pasos */}
        {show.contact ? (
          <section id="contact" className={`grid border-b ${hair} md:grid-cols-2`}>
            <div className={`border-b ${hair} ${pad} py-[clamp(40px,6vw,80px)] md:border-b-0 md:border-r`}>
              <p className={kicker}>{t("contactEyebrow")}</p>
              <h2 className={`${serif} mt-4 max-w-[14ch] text-[clamp(40px,5.4vw,76px)] leading-[1]`}>
                <Emph value={tx(c.contact.heading) || t("contactHeading")} emClass="italic" />
              </h2>
              <p className="mt-5 max-w-[42ch] text-[var(--w-muted)]">{tx(c.contact.body) || t("contactBody")}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <WLink href={links.sessions} preview={preview} className={btn}>
                  {t("bookSession")}
                </WLink>
                {view.contacts.map((l) => (
                  <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" className={ghost}>
                    <ContactIcon kind={l.kind} /> {l.label}
                  </a>
                ))}
              </div>
              <WebsiteContactForm view={view} t={t} preview={preview} />
            </div>
            <ol className={`${pad} py-[clamp(40px,6vw,80px)]`}>
              {steps.map((s, i) => (
                <li key={i} className={`flex items-baseline gap-6 border-t ${hair} py-6 last:border-b`}>
                  <span className={`${serif} w-hf text-[40px] italic leading-none`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[16px]">{s}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* Preguntas */}
        {show.faq ? (
          <section className={`grid gap-8 border-b ${hair} ${pad} py-12 md:grid-cols-[1fr_1.6fr]`}>
            <div>
              <p className={kicker}>{t("faqEyebrow")}</p>
              <h2 className={`${serif} mt-3 text-[clamp(32px,3.6vw,48px)] leading-none`}>{plain(tx(c.faq.heading) || t("faqHeading"))}</h2>
            </div>
            <FaqList
              items={faq}
              tx={tx}
              className={`border-b ${hair}`}
              itemClass={`border-t ${hair}`}
              qClass={`${serif} text-[22px]`}
              aClass="pb-5 pr-10 text-[14px] leading-relaxed text-[var(--w-muted)]"
            />
          </section>
        ) : null}

        <footer className={`grid gap-8 ${pad} py-12 md:grid-cols-[1.4fr_1fr_1fr]`}>
          <div>
            <span className="font-[family-name:var(--font-w-script)] text-[52px] leading-none">{studio.name}</span>
            {lead ? <p className="mt-4 max-w-[34ch] text-[14px] text-[var(--w-muted)]">{lead}</p> : null}
          </div>
          <ul className="space-y-2 text-[12px] uppercase tracking-[0.18em]">
            {show.about ? <li><a href="#about">{t("navAbout")}</a></li> : null}
            {show.sessions ? <li><a href="#sessions">{t("navSessions")}</a></li> : null}
            {show.portfolio ? <li><a href="#portfolio">{t("navPortfolio")}</a></li> : null}
          </ul>
          <ul className="space-y-2 text-[12px] uppercase tracking-[0.18em]">
            {view.contacts.map((l) => (
              <li key={l.kind}>
                <a href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className={`flex flex-wrap justify-between gap-4 border-t ${hair} pt-5 text-[12px] text-[var(--w-muted)] md:col-span-3`}>
            <span>
              © {new Date().getFullYear()} {studio.name}
            </span>
            <span className="flex gap-5">
              <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
              <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
