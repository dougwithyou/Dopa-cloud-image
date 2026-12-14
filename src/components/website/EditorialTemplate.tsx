import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { pickBi } from "@/lib/website/content";
import { ArrowDot, ContactIcon, Emph, WBrand, WImg, WMenu, WLink, plain, portfolioPhotos, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";

/**
 * Plantilla "Editorial": láminas redondeadas sobre un fondo de color, como una
 * presentación — bienvenida con texto grande, lámina oscura numerada, mosaico
 * de cifras y fotos, y tarjetas de sesiones.
 */
export function EditorialTemplate({ view, t, preview }: TemplateProps) {
  const { content: c, locale: loc, studio } = view;
  const links = siteLinks(view);
  const year = new Date().getFullYear();
  const hero = c.hero.images.map((i) => view.image(i));
  const aboutImg = view.image(c.about.image);
  const title = pickBi(loc, c.hero.title) || studio.name;
  const lead = pickBi(loc, c.hero.lead);
  const eyebrow = pickBi(loc, c.hero.eyebrow) || t("welcome");
  const photos = portfolioPhotos(view, 6);
  const testimonials = c.testimonials.items;
  const showAbout = c.about.show;
  const showSessions = c.sessions.show && view.sessions.length > 0;
  const showPortfolio = c.portfolio.show && photos.length > 0;
  const showTestimonials = c.testimonials.show && testimonials.length > 0;
  let n = 0;
  const num = () => String(++n).padStart(2, "0");
  const pill = "inline-flex items-center rounded-full border border-current/25 px-3 py-1 text-[12px] font-medium uppercase tracking-[0.12em]";
  const slide = "mx-3 mb-3 overflow-hidden rounded-[22px] sm:mx-5 sm:mb-5 sm:rounded-[28px]";
  const stats = c.about.stats;

  return (
    <div className="min-h-screen bg-[var(--w-surface)] pt-3 font-[family-name:var(--font-w-sans)] text-[var(--w-ink)] sm:pt-5">
      {/* Encabezado */}
      <header className={`${slide} flex items-center justify-between gap-3 bg-[var(--w-bg)] px-5 py-3.5 sm:px-7`}>
        <WBrand view={view} preview={preview} />
        <nav className="flex items-center gap-1.5 text-[13px]">
          {showAbout ? <a href="#about" className="hidden rounded-full px-3 py-1.5 hover:bg-[var(--w-surface)] md:inline">{t("navAbout")}</a> : null}
          {showSessions ? <a href="#sessions" className="hidden rounded-full px-3 py-1.5 hover:bg-[var(--w-surface)] md:inline">{t("navSessions")}</a> : null}
          {showPortfolio ? <a href="#portfolio" className="hidden rounded-full px-3 py-1.5 hover:bg-[var(--w-surface)] md:inline">{t("navPortfolio")}</a> : null}
          <span className="hidden px-2 text-[12px] uppercase tracking-[0.12em] text-[var(--w-ink)] md:inline">
            <LocaleSwitch />
          </span>
          <WLink href={links.sessions} preview={preview} className="rounded-full bg-[var(--w-dark)] px-4 py-2.5 text-[13px] font-medium text-[var(--w-on-dark)]">
            {t("book")}
          </WLink>
          <WMenu view={view} t={t} preview={preview} show={{ about: showAbout, sessions: showSessions, portfolio: showPortfolio, contact: c.contact.show }} className="-mr-2" />
        </nav>
      </header>

      {/* Bienvenida */}
      <section className={`${slide} relative bg-[var(--w-bg)] px-6 pb-8 pt-7 sm:px-12 sm:pb-10 sm:pt-9`}>
        <div className="flex items-start justify-between gap-4">
          <span className={pill}>{eyebrow}</span>
          {hero[1] ? <WImg img={hero[1]} alt="" eager className="hidden h-24 w-44 rounded-xl sm:block" /> : null}
        </div>
        <h1 className="mx-auto mt-8 max-w-[22ch] text-center text-[clamp(30px,5.2vw,64px)] font-medium leading-[1.04] tracking-[-0.03em] sm:mt-4">
          <Emph value={title} emClass="text-[var(--w-accent)]" />
          {lead ? <span className="text-[var(--w-muted)]"> {lead}</span> : null}
        </h1>
        <div className="mt-8 flex items-end justify-between gap-4">
          {hero[2] ? <WImg img={hero[2]} alt="" className="h-20 w-32 rounded-xl sm:h-28 sm:w-48" /> : <span />}
          <a href={showAbout ? "#about" : "#contact"} className="flex items-center gap-2">
            <span className={pill}>{t("navAbout")}</span>
            <ArrowDot className="h-8 w-8 border-current/25" />
          </a>
        </div>
      </section>

      {/* Foto principal */}
      {hero[0] ? (
        <section className={`${slide} relative h-[62svh] min-h-[360px]`}>
          <WImg img={hero[0]} alt={plain(title)} eager className="absolute inset-0 h-full w-full" />
        </section>
      ) : null}

      {/* Sobre mí: lámina oscura numerada */}
      {showAbout ? (
        <section id="about" className={`${slide} grid gap-8 bg-[var(--w-dark)] px-6 py-8 text-[var(--w-on-dark)] sm:px-12 sm:py-12 md:grid-cols-[1.3fr_1fr]`}>
          <div className="flex flex-col justify-between gap-10">
            <span className={`${pill} self-start bg-[var(--w-on-dark)] text-[var(--w-dark)]`}>{t("aboutEyebrow")}</span>
            <h2 className="flex items-end gap-4 text-[clamp(36px,6.5vw,84px)] font-medium leading-[0.98] tracking-[-0.035em]">
              <span>{plain(pickBi(loc, c.about.heading) || t("aboutHeading", { studio: studio.name }))}</span>
              <ArrowDot className="mb-3 hidden h-12 w-12 border-current/40 sm:inline-flex" />
            </h2>
          </div>
          <div className="flex flex-col justify-between gap-8">
            <span className="text-right text-[clamp(90px,14vw,190px)] font-light leading-[0.8] tracking-[-0.06em]">{num()}</span>
            <p className="whitespace-pre-line text-right text-[15px] leading-relaxed">{pickBi(loc, c.about.body)}</p>
          </div>
        </section>
      ) : null}

      {/* Mosaico: cifras y fotos */}
      {showAbout && (stats.length > 0 || aboutImg) ? (
        <section className={`${slide} grid grid-cols-2 gap-2.5 bg-[var(--w-bg)] p-2.5 sm:grid-cols-4 sm:gap-3 sm:p-3`}>
          <div className="col-span-2 flex min-h-[170px] flex-col items-center justify-center rounded-2xl bg-[var(--w-dark)] p-6 text-center text-[var(--w-on-dark)]">
            {stats[0] ? (
              <>
                <span className="text-[clamp(32px,4vw,48px)] font-medium uppercase leading-none tracking-[-0.03em]">{stats[0].value}</span>
                <span className="mt-2 text-[13px]">{pickBi(loc, stats[0].label)}</span>
              </>
            ) : (
              <span className="text-[clamp(26px,3vw,38px)] font-medium tracking-[-0.03em]">{studio.name}</span>
            )}
          </div>
          <WImg img={aboutImg ?? hero[0]} alt="" className="col-span-2 h-[170px] w-full rounded-2xl sm:h-full" />
          <WImg img={hero[1] ?? hero[0]} alt="" className="col-span-2 h-[170px] w-full rounded-2xl" />
          {stats.slice(1).map((s, i) => (
            <div
              key={i}
              className={`flex min-h-[170px] flex-col justify-between rounded-2xl p-4 ${i === 0 ? "bg-[var(--w-surface)]" : "bg-[var(--w-muted)] text-[var(--w-bg)]"}`}
            >
              <span className="text-[30px] font-medium leading-none tracking-[-0.03em]">{s.value}</span>
              <span className="text-[13px] leading-tight">{pickBi(loc, s.label)}</span>
            </div>
          ))}
        </section>
      ) : null}

      {/* Sesiones */}
      {showSessions ? (
        <section id="sessions" className={`${slide} bg-[var(--w-bg)] px-5 py-7 sm:px-10 sm:py-10`}>
          <div className="flex items-center gap-2">
            <ArrowDot className="h-8 w-8 border-current/25" />
            <span className={pill}>{t("sessionsEyebrow")}</span>
            <span className="ml-auto text-[12px] font-medium text-[var(--w-muted)]">{num()}</span>
          </div>
          <h2 className="mt-6 max-w-[18ch] text-[clamp(30px,4.5vw,52px)] font-medium leading-[1.02] tracking-[-0.03em]">
            {plain(pickBi(loc, c.sessions.heading) || t("sessionsHeading"))}
          </h2>
          {pickBi(loc, c.sessions.lead) ? <p className="mt-3 max-w-[56ch] text-[15px] text-[var(--w-muted)]">{pickBi(loc, c.sessions.lead)}</p> : null}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {view.sessions.slice(0, 6).map((s, i) => (
              <WLink
                key={s.slug}
                href={links.landing(s.slug)}
                preview={preview}
                className={`group flex flex-col overflow-hidden rounded-2xl ${i % 3 === 1 ? "bg-[var(--w-dark)] text-[var(--w-on-dark)]" : "bg-[var(--w-surface)]"}`}
              >
                <WImg img={s.image} alt={s.title} className="aspect-[4/3] w-full" />
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <h3 className="text-[22px] font-medium leading-tight tracking-[-0.02em]">{s.title}</h3>
                  {s.summary ? <p className="line-clamp-3 text-[14px] leading-relaxed">{s.summary}</p> : null}
                  <div className="mt-auto flex items-center justify-between pt-3 text-[13px]">
                    <span className="font-medium">{s.price ? t("from", { price: s.price }) : ""}</span>
                    <ArrowDot dir="up" className="h-8 w-8 border-current/30 transition group-hover:rotate-45" />
                  </div>
                </div>
              </WLink>
            ))}
          </div>
        </section>
      ) : null}

      {/* Portafolio */}
      {showPortfolio ? (
        <section id="portfolio" className={`${slide} bg-[var(--w-bg)] px-5 py-7 sm:px-10 sm:py-10`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className={pill}>{t("portfolioEyebrow")}</span>
              <h2 className="mt-5 text-[clamp(30px,4.5vw,52px)] font-medium leading-[1.02] tracking-[-0.03em]">
                {plain(pickBi(loc, c.portfolio.heading) || t("portfolioHeading"))}
              </h2>
              {pickBi(loc, c.portfolio.lead) ? <p className="mt-3 max-w-[56ch] text-[15px] text-[var(--w-muted)]">{pickBi(loc, c.portfolio.lead)}</p> : null}
            </div>
            <WLink href={links.portfolio} preview={preview} className="flex items-center gap-2 text-[13px] font-medium">
              {t("seePortfolio")} <ArrowDot dir="right" className="h-8 w-8 border-current/25" />
            </WLink>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            {photos.map((p, i) => (
              <WImg
                key={p.id}
                img={{ src: p.src, position: "50% 50%" }}
                alt={p.section}
                className={`w-full rounded-2xl ${i === 0 ? "row-span-2 h-full min-h-[260px]" : "aspect-[4/3]"}`}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Testimonios */}
      {showTestimonials ? (
        <section className={`${slide} bg-[var(--w-bg)] px-5 py-7 sm:px-10 sm:py-10`}>
          <span className={pill}>{t("testimonialsEyebrow")}</span>
          <h2 className="mt-5 text-[clamp(28px,4vw,46px)] font-medium tracking-[-0.03em]">
            {plain(pickBi(loc, c.testimonials.heading) || t("testimonialsHeading"))}
          </h2>
          <div className="mt-7 grid gap-3 md:grid-cols-3">
            {testimonials.map((q, i) => (
              <figure key={i} className={`rounded-2xl p-6 ${i === 1 ? "bg-[var(--w-dark)] text-[var(--w-on-dark)]" : "bg-[var(--w-surface)]"}`}>
                <blockquote className="text-[15px] leading-relaxed">“{pickBi(loc, q.quote)}”</blockquote>
                <figcaption className="mt-5 text-[12px] font-medium uppercase tracking-[0.14em]">{q.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Contacto */}
      {c.contact.show ? (
        <section id="contact" className={`${slide} bg-[var(--w-dark)] px-6 py-10 text-[var(--w-on-dark)] sm:px-12 sm:py-14`}>
          <span className={`${pill} bg-[var(--w-on-dark)] text-[var(--w-dark)]`}>{t("contactEyebrow")}</span>
          <h2 className="mt-8 max-w-[16ch] text-[clamp(36px,6vw,76px)] font-medium leading-[0.98] tracking-[-0.035em]">
            {plain(pickBi(loc, c.contact.heading) || t("contactHeading"))}
          </h2>
          <p className="mt-4 max-w-[50ch] text-[15px]">{pickBi(loc, c.contact.body) || t("contactBody")}</p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <WLink href={links.sessions} preview={preview} className="rounded-full bg-[var(--w-on-dark)] px-5 py-3 text-[13px] font-medium text-[var(--w-dark)]">
              {t("bookSession")}
            </WLink>
            {view.contacts.map((l) => (
              <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-current/30 px-4 py-3 text-[13px]">
                <ContactIcon kind={l.kind} /> {l.label}
              </a>
            ))}
          </div>
          <WebsiteContactForm view={view} t={t} preview={preview} tone="dark" />
        </section>
      ) : null}

      <footer className="flex flex-wrap justify-between gap-3 px-6 pb-8 pt-3 text-[12px] font-medium uppercase tracking-[0.12em] text-[var(--w-ink)] sm:px-9">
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
