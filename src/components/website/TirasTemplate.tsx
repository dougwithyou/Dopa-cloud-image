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
import { StripsReel, type Strip } from "./StripsReel";

const MAX_STRIPS = 5;

/**
 * Plantilla "Tiras" (de la página de Hi Dopa Studio): blanca, negra y gris,
 * titular enorme en sans gruesa que sube palabra por palabra, tiras de fotos
 * que se abren solas una cada 3,5 s, cinta de servicios en movimiento,
 * tarjetas negras de sesiones, mosaico, preguntas y pie negro con el nombre
 * del estudio en grande.
 */
export function TirasTemplate({ view, t, preview }: TemplateProps) {
  const { c, tx, hero, aboutImg, faq, testimonials, show } = siteData(view);
  const { studio } = view;
  const links = siteLinks(view);
  const title = pickBi(view.locale, c.hero.title) || studio.name;
  const lead = tx(c.hero.lead);
  const eyebrow = tx(c.hero.eyebrow);
  const photos = portfolioPhotos(view, 14);
  const es = view.locale === "es";

  // Tiras: las fotos de portada y, para completar, las del portafolio (con su carpeta).
  const strips: Strip[] = hero.map((img, i) => ({
    src: img.src,
    position: img.position,
    alt: studio.name,
    title: view.sessions[i]?.title ?? null,
    sub: view.sessions[i]?.summary ?? null,
  }));
  const used = new Set(strips.map((s) => s.src));
  for (const p of photos) {
    if (strips.length >= MAX_STRIPS) break;
    if (used.has(p.src)) continue;
    used.add(p.src);
    strips.push({ src: p.src, position: "50% 40%", alt: p.section, title: p.section, sub: null });
  }
  const masonry = photos.filter((p) => !strips.slice(0, 3).some((s) => s.src === p.src)).slice(0, 9);

  // Cinta: los nombres de las sesiones y de las carpetas del portafolio.
  const words = [...new Set([...view.sessions.map((s) => s.title), ...view.portfolio.filter((s) => s.photos.length).map((s) => s.title)])].slice(0, 8);

  const tag = "inline-flex items-center self-start gap-2 text-[13px] font-medium text-[var(--w-muted)] before:h-[7px] before:w-[7px] before:rounded-[2px] before:border-[1.5px] before:border-current before:content-['']";
  const btn =
    "group inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-full bg-[var(--w-accent)] px-[22px] text-[15px] font-medium text-[var(--w-on-accent)] transition hover:-translate-y-0.5 hover:opacity-90";
  const ghost =
    "inline-flex min-h-[46px] items-center justify-center rounded-full px-[22px] text-[15px] font-medium shadow-[inset_0_0_0_1.5px_var(--w-ink)] transition hover:bg-[var(--w-ink)] hover:text-[var(--w-bg)]";
  const arrow = <span aria-hidden className="transition group-hover:translate-x-1">→</span>;
  const h2 = "text-[clamp(34px,4.6vw,62px)] font-bold leading-[0.98]";
  const wrap = "mx-auto max-w-[1240px] px-[max(4vw,16px)]";

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--w-bg)] font-[family-name:var(--font-w-sans)] text-[16px] leading-[1.55] text-[var(--w-ink)]">
      <header className="sticky top-0 z-20 border-b border-[var(--w-line)] bg-[var(--w-bg)]/95 backdrop-blur">
        <div className={`${wrap} flex h-[68px] items-center justify-between gap-4`}>
          <WBrand view={view} preview={preview} />
          <nav className="hidden gap-1 md:flex">
            {show.about ? <a href="#about" className="rounded-full px-3.5 py-2.5 text-[15px] text-[var(--w-muted)] transition hover:bg-[var(--w-surface)] hover:text-[var(--w-ink)]">{t("navAbout")}</a> : null}
            {show.sessions ? <a href="#sessions" className="rounded-full px-3.5 py-2.5 text-[15px] text-[var(--w-muted)] transition hover:bg-[var(--w-surface)] hover:text-[var(--w-ink)]">{t("navSessions")}</a> : null}
            {show.portfolio ? <a href="#portfolio" className="rounded-full px-3.5 py-2.5 text-[15px] text-[var(--w-muted)] transition hover:bg-[var(--w-surface)] hover:text-[var(--w-ink)]">{t("navPortfolio")}</a> : null}
            {show.faq ? <a href="#faq" className="rounded-full px-3.5 py-2.5 text-[15px] text-[var(--w-muted)] transition hover:bg-[var(--w-surface)] hover:text-[var(--w-ink)]">{t("faqEyebrow")}</a> : null}
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden text-[13px] uppercase tracking-[0.08em] text-[var(--w-muted)] md:inline">
              <LocaleSwitch />
            </span>
            <WLink href={links.sessions} preview={preview} className="hidden min-h-[42px] items-center rounded-full bg-[var(--w-accent)] px-5 text-[15px] font-medium text-[var(--w-on-accent)] sm:inline-flex">
              {t("book")}
            </WLink>
            <WMenu view={view} t={t} preview={preview} show={{ about: show.about, sessions: show.sessions, portfolio: show.portfolio, contact: show.contact }} className="-mr-2" />
          </div>
        </div>
      </header>

      <main>
        {/* Portada: titular y tiras */}
        <section className={`${wrap} pb-6 pt-[clamp(28px,5vw,64px)]`}>
          <div className="grid items-end gap-8 md:grid-cols-[1.6fr_1fr]">
            <h1 className="text-[clamp(46px,8.2vw,118px)] font-extrabold leading-[0.92] tracking-[-0.055em]">
              {plain(title)
                .split(/\s+/)
                .filter(Boolean)
                .map((w, i) => (
                  <span key={i} className="w-word" style={{ animationDelay: `${i * 80}ms` }}>
                    {w}&nbsp;
                  </span>
                ))}
            </h1>
            <div className="flex flex-col items-start gap-4 pb-2.5">
              {eyebrow ? <span className={tag}>{eyebrow}</span> : null}
              {lead ? <p className="max-w-[34ch] text-[17px] opacity-85">{lead}</p> : null}
              <WLink href={links.sessions} preview={preview} className={btn}>
                {t("bookSession")} {arrow}
              </WLink>
            </div>
          </div>
          {strips.length ? (
            <div className="mt-[clamp(28px,4vw,48px)]">
              <StripsReel items={strips} hint={strips.length > 1 ? (es ? "Las fotos se abren solas; toca una para verla." : "Photos open on their own; tap one to see it.") : undefined} />
            </div>
          ) : null}
        </section>

        {/* Sobre mí */}
        {show.about ? (
          <section id="about" className={`${wrap} py-[clamp(64px,9vw,130px)]`}>
            <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
              <span className={tag}>{t("aboutEyebrow")}</span>
              <div>
                <h2 className="max-w-[26ch] text-[clamp(24px,3.1vw,40px)] font-medium leading-[1.18] tracking-[-0.03em]">
                  <Emph value={tx(c.about.heading) || t("aboutHeading", { studio: studio.name })} emClass="text-[var(--w-muted)]" />
                </h2>
                {tx(c.about.body) ? <p className="mt-5 max-w-[60ch] whitespace-pre-line text-[16px] text-[var(--w-muted)]">{tx(c.about.body)}</p> : null}
                <div className="mt-7 flex items-center gap-3.5">
                  {aboutImg ? <WImg img={aboutImg} alt={studio.name} className="h-14 w-14 rounded-full" /> : null}
                  <span className="font-[family-name:var(--font-w-script)] text-[40px] leading-none">{studio.name}</span>
                </div>
                {c.about.stats.length ? (
                  <div className="mt-10 flex flex-wrap gap-[clamp(24px,5vw,72px)] border-t border-[var(--w-line)] pt-6">
                    {c.about.stats.map((s, i) => (
                      <div key={i} className="text-[14px] text-[var(--w-muted)]">
                        <b className="w-hf mb-1.5 block text-[clamp(30px,3.6vw,46px)] font-bold leading-none tracking-[-0.04em] text-[var(--w-ink)]">{s.value}</b>
                        {tx(s.label)}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        {/* Cinta de servicios */}
        {words.length >= 2 ? (
          <div className="w-marquee overflow-hidden border-y border-[var(--w-ink)] py-[18px]" aria-label={words.join(", ")}>
            <div className="w-track" aria-hidden>
              {[0, 1].map((rep) =>
                [...words, ...words].map((w, i) => (
                  <span key={`${rep}-${i}`} className="flex items-center">
                    <span className={`w-hf whitespace-nowrap px-[22px] text-[clamp(28px,4vw,52px)] font-bold uppercase leading-none tracking-[-0.04em] ${i % 2 ? "w-outline" : ""}`}>{w}</span>
                    <i className="h-3 w-3 shrink-0 rounded-[3px] bg-[var(--w-ink)]" />
                  </span>
                )),
              )}
            </div>
          </div>
        ) : null}

        {/* Sesiones: tarjetas negras */}
        {show.sessions ? (
          <section id="sessions" className={`${wrap} py-[clamp(64px,9vw,120px)]`}>
            <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
              <div>
                <span className={tag}>{t("sessionsEyebrow")}</span>
                <h2 className={`${h2} mt-3.5`}>{plain(tx(c.sessions.heading) || t("sessionsHeading"))}</h2>
                {tx(c.sessions.lead) ? <p className="mt-3 max-w-[56ch] text-[var(--w-muted)]">{tx(c.sessions.lead)}</p> : null}
              </div>
              <WLink href={links.sessions} preview={preview} className={ghost}>
                {t("seeSessions")}
              </WLink>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {view.sessions.slice(0, 6).map((s) => (
                <WLink
                  key={s.slug}
                  href={links.landing(s.slug)}
                  preview={preview}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-[var(--w-dark)] text-[var(--w-on-dark)] transition duration-500 hover:-translate-y-1.5"
                >
                  <div className="h-[230px] overflow-hidden">
                    <WImg img={s.image} alt={s.title} className="h-full w-full transition duration-1000 group-hover:scale-[1.06]" />
                  </div>
                  <div className="flex flex-col gap-2 px-[22px] pb-[26px] pt-[22px]">
                    <h3 className="text-[24px] font-semibold tracking-[-0.03em]">{s.title}</h3>
                    {s.summary ? <p className="text-[15px] opacity-75">{s.summary}</p> : null}
                    {s.price ? <p className="text-[14px] font-medium opacity-90">{t("from", { price: s.price })}</p> : null}
                  </div>
                </WLink>
              ))}
            </div>
          </section>
        ) : null}

        {/* Portafolio: mosaico */}
        {show.portfolio && masonry.length ? (
          <section id="portfolio" className={`${wrap} pb-[clamp(64px,9vw,120px)]`}>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <span className={tag}>{t("portfolioEyebrow")}</span>
                <h2 className={`${h2} mt-3.5`}>{plain(tx(c.portfolio.heading) || t("portfolioHeading"))}</h2>
                {tx(c.portfolio.lead) ? <p className="mt-3 max-w-[56ch] text-[var(--w-muted)]">{tx(c.portfolio.lead)}</p> : null}
              </div>
              <WLink href={links.portfolio} preview={preview} className={ghost}>
                {t("seePortfolio")}
              </WLink>
            </div>
            <div className="mt-9 columns-2 gap-3 sm:columns-3 [&>*]:mb-3">
              {masonry.map((p) => (
                <figure key={p.id} className="group relative break-inside-avoid overflow-hidden rounded-xl">
                  <WImg img={{ src: p.src, position: "50% 50%" }} alt={p.section} className="w-full transition duration-700 group-hover:scale-[1.03]" />
                  <figcaption className="absolute bottom-2.5 left-3 translate-y-1.5 rounded-full bg-[var(--w-bg)] px-2.5 py-1 text-[13px] opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                    {p.section}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        {/* Testimonios */}
        {show.testimonials ? (
          <section className="bg-[var(--w-surface)] py-[clamp(64px,9vw,120px)]">
            <div className={`${wrap} grid gap-8 md:grid-cols-[1fr_2fr]`}>
              <span className={tag}>{t("testimonialsEyebrow")}</span>
              <div className="space-y-12">
                {testimonials.map((q, i) => (
                  <figure key={i}>
                    <blockquote className="w-hf text-[clamp(26px,3.4vw,44px)] font-medium leading-[1.15] tracking-[-0.03em] text-[var(--w-muted)]">“{tx(q.quote)}”</blockquote>
                    <figcaption className="mt-5 text-[14px] text-[var(--w-muted)]">{q.name}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* Preguntas */}
        {show.faq ? (
          <section id="faq" className={`${wrap} py-[clamp(64px,9vw,120px)]`}>
            <div className="grid gap-10 md:grid-cols-[1fr_1.5fr]">
              <div>
                <span className={tag}>{t("faqEyebrow")}</span>
                <h2 className={`${h2} mt-3.5`}>{plain(tx(c.faq.heading) || t("faqHeading"))}</h2>
              </div>
              <FaqList
                items={faq}
                tx={tx}
                className="border-b border-[var(--w-line)]"
                itemClass="border-t border-[var(--w-line)]"
                qClass="min-h-[64px] items-center text-[18px] font-medium tracking-[-0.02em]"
                aClass="pb-5 pr-12 text-[15px] leading-relaxed text-[var(--w-muted)]"
              />
            </div>
          </section>
        ) : null}

        {/* Contacto */}
        {show.contact ? (
          <section id="contact" className="border-t border-[var(--w-line)] py-[clamp(48px,7vw,96px)]">
            <div className={`${wrap} flex flex-wrap items-end justify-between gap-6`}>
              <div>
                <h2 className="max-w-[12ch] text-[clamp(38px,6vw,84px)] font-extrabold leading-[0.95] tracking-[-0.05em]">
                  {plain(tx(c.contact.heading) || t("contactHeading"))}
                </h2>
                <p className="mt-4 max-w-[46ch] text-[var(--w-muted)]">{tx(c.contact.body) || t("contactBody")}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <WLink href={links.sessions} preview={preview} className={btn}>
                  {t("bookSession")} {arrow}
                </WLink>
                {view.contacts.map((l) => (
                  <a key={l.kind} href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer" className={`${ghost} gap-2`}>
                    <ContactIcon kind={l.kind} /> {l.label}
                  </a>
                ))}
              </div>
            </div>
            <div className={wrap}>
              <WebsiteContactForm view={view} t={t} preview={preview} />
            </div>
          </section>
        ) : null}
      </main>

      <footer className="overflow-hidden bg-[var(--w-dark)] pb-7 pt-14 text-[var(--w-on-dark)]">
        <div className={wrap}>
          <div className="flex flex-wrap justify-between gap-8">
            {lead ? <p className="max-w-[30ch] opacity-70">{lead}</p> : <span />}
            <div className="flex flex-wrap gap-14 text-[15px]">
              <div>
                <b className="mb-3 block text-[13px] font-medium opacity-60">{studio.name}</b>
                <ul className="flex flex-col gap-2 opacity-80">
                  {show.about ? <li><a href="#about" className="hover:opacity-100">{t("navAbout")}</a></li> : null}
                  {show.sessions ? <li><a href="#sessions">{t("navSessions")}</a></li> : null}
                  {show.portfolio ? <li><a href="#portfolio">{t("navPortfolio")}</a></li> : null}
                </ul>
              </div>
              {view.contacts.length ? (
                <div>
                  <b className="mb-3 block text-[13px] font-medium opacity-60">{t("navContact")}</b>
                  <ul className="flex flex-col gap-2 opacity-80">
                    {view.contacts.map((l) => (
                      <li key={l.kind}>
                        <a href={l.href} target={l.kind === "email" ? undefined : "_blank"} rel="noopener noreferrer">
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
          <p aria-hidden className="w-hf mt-14 whitespace-nowrap text-[clamp(44px,10.5vw,152px)] font-semibold leading-none tracking-[-0.06em]">
            {studio.name}
          </p>
          <div className="mt-7 flex flex-wrap justify-between gap-4 border-t border-current/15 pt-5 text-[13px] opacity-60">
            <span>
              © {new Date().getFullYear()} {studio.name}
            </span>
            <span className="flex gap-5">
              <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
              <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
