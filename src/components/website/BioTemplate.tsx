import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { ContactIcon, Emph, FaqList, WBrand, WImg, WLink, plain, portfolioPhotos, siteData, siteLinks, type TemplateProps, WebsiteContactForm } from "./shared";

/**
 * Plantilla "Enlace en bio": pensada para el enlace de Instagram. En el
 * teléfono es una sola columna; en la computadora, dos paneles: portada con
 * el nombre y tarjetas de sesiones, y al lado "Sobre mí", foto y dudas.
 */
export function BioTemplate({ view, t, preview }: TemplateProps) {
  const { studio } = view;
  const { c, tx, hero, aboutImg, faq, testimonials, show } = siteData(view);
  const links = siteLinks(view);
  const name = tx(c.hero.title) || studio.name;
  const serif = "font-[family-name:var(--font-w-serif)]";
  const caps = "text-[12px] font-medium uppercase tracking-[0.14em]";
  const photos = portfolioPhotos(view, 6);
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[var(--w-surface)] px-3 py-6 font-[family-name:var(--font-w-sans)] text-[var(--w-ink)] sm:px-6 sm:py-12">
      <div className="mx-auto grid max-w-[960px] items-start gap-6 md:grid-cols-2">
        {/* Panel 1: portada y sesiones */}
        <div className="overflow-hidden rounded-[22px] bg-[var(--w-bg)] shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
          <div className="relative bg-[var(--w-surface)]">
            <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 px-5 py-4">
              <WBrand view={view} preview={preview} surface="photo" size="bio" />
              <span className={`${caps} rounded-full bg-white/90 px-3.5 py-2 text-[12px] text-[#1e1f21] shadow-sm backdrop-blur`}>
                <LocaleSwitch />
              </span>
            </div>
            <WImg img={hero[0] ?? aboutImg} alt={plain(name)} eager className="aspect-[4/5] w-full" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[var(--w-surface)] via-[var(--w-surface)]/70 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 px-6 pb-7 text-center">
              <h1 className={`${serif} text-[clamp(38px,9vw,52px)] leading-none tracking-[-0.01em]`}>
                <Emph value={name} emClass="italic" />
              </h1>
              {tx(c.hero.eyebrow) ? <p className={`${caps} mt-3`}>{tx(c.hero.eyebrow)}</p> : null}
            </div>
          </div>
          {tx(c.hero.lead) ? <p className="px-7 pt-6 text-center text-[15px] leading-relaxed text-[var(--w-ink)]">{tx(c.hero.lead)}</p> : null}

          <div id="sessions" className="space-y-3 p-5">
            {show.sessions
              ? view.sessions.slice(0, 6).map((s, i) => {
                  const dark = i % 2 === 1;
                  return (
                    <WLink
                      key={s.slug}
                      href={links.landing(s.slug)}
                      preview={preview}
                      className={`flex min-h-[116px] overflow-hidden rounded-xl border ${dark ? "flex-row-reverse border-transparent bg-[var(--w-dark)] text-[var(--w-on-dark)]" : "border-[var(--w-line)] bg-[var(--w-bg)]"}`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-3">
                        <h2 className={`${serif} line-clamp-2 text-[24px] italic leading-[1.1]`}>{s.title}</h2>
                        <p className="mt-1 line-clamp-2 text-[13px] leading-snug">{s.summary ?? (s.price ? t("from", { price: s.price }) : "")}</p>
                        {s.summary && s.price ? <p className={`${caps} mt-1.5`}>{t("from", { price: s.price })}</p> : null}
                      </div>
                      <WImg img={s.image} alt="" className="min-h-full w-[38%] shrink-0 self-stretch" />
                    </WLink>
                  );
                })
              : null}
            {show.portfolio ? (
              <WLink href={links.portfolio} preview={preview} className="flex h-[108px] overflow-hidden rounded-xl border border-[var(--w-line)]">
                <div className="grid w-[46%] shrink-0 grid-cols-2 gap-px">
                  {photos.slice(0, 4).map((p) => (
                    <WImg key={p.id} img={{ src: p.src, position: "50% 50%" }} alt="" className="h-full w-full" />
                  ))}
                </div>
                <div className="flex flex-1 flex-col justify-center px-5">
                  <h2 className={`${serif} text-[26px] italic`}>{t("navPortfolio")}</h2>
                  <p className="text-[13px]">{t("seePortfolio")} →</p>
                </div>
              </WLink>
            ) : null}
            <WLink
              href={links.sessions}
              preview={preview}
              className={`${caps} block rounded-xl bg-[var(--w-accent)] px-5 py-4 text-center text-[var(--w-on-accent)]`}
            >
              {t("bookSession")}
            </WLink>
            {view.contacts.length ? (
              <div className="flex justify-center gap-3 pt-2">
                {view.contacts.map((l) => (
                  <a
                    key={l.kind}
                    href={l.href}
                    target={l.kind === "email" ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    aria-label={l.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--w-line)]"
                  >
                    <ContactIcon kind={l.kind} />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Panel 2: sobre mí, foto y dudas */}
        <div className="overflow-hidden rounded-[22px] bg-[var(--w-bg)] shadow-[0_20px_60px_rgba(0,0,0,0.08)] md:mt-20">
          {show.about ? (
            <div id="about" className="px-7 py-9">
              <h2 className={`${serif} text-[40px] leading-none`}>
                <Emph value={tx(c.about.heading) || t("aboutEyebrow")} emClass="italic" />
              </h2>
              {tx(c.about.body) ? <p className="mt-4 whitespace-pre-line text-[13px] leading-relaxed text-[var(--w-muted)]">{tx(c.about.body)}</p> : null}
              {c.about.stats.length ? (
                <div className="mt-6 flex gap-8">
                  {c.about.stats.map((s, i) => (
                    <div key={i}>
                      <div className={`${serif} text-[28px] leading-none`}>{s.value}</div>
                      <div className={`${caps} mt-1 text-[12px] text-[var(--w-muted)]`}>{tx(s.label)}</div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <WImg img={aboutImg ?? hero[1] ?? hero[0] ?? null} alt={studio.name} className="aspect-[4/5] w-full bg-[var(--w-surface)]" />

          {show.testimonials ? (
            <div className="space-y-6 px-7 py-9">
              {testimonials.map((q, i) => (
                <figure key={i}>
                  <blockquote className={`${serif} text-[20px] italic leading-snug`}>“{tx(q.quote)}”</blockquote>
                  <figcaption className={`${caps} mt-2 text-[var(--w-muted)]`}>{q.name}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}

          {show.faq ? (
            <div className="bg-[var(--w-dark)] px-7 py-9 text-[var(--w-on-dark)]">
              <h2 className={`${serif} text-center text-[34px] leading-none`}>
                <Emph value={tx(c.faq.heading) || t("faqHeading")} emClass="italic" />
              </h2>
              <FaqList
                items={faq}
                tx={tx}
                className="mt-6 border border-current/25"
                itemClass="border-t border-current/25 px-5 first:border-t-0"
                qClass="text-[13px] font-semibold"
                aClass="pb-4 text-[12px] leading-relaxed opacity-80"
              />
            </div>
          ) : null}

          {show.contact ? (
            <div id="contact" className="px-7 py-9 text-center">
              <h2 className={`${serif} text-[30px] leading-tight`}>{plain(tx(c.contact.heading) || t("contactHeading"))}</h2>
              <p className="mx-auto mt-2 max-w-[36ch] text-[12px] text-[var(--w-muted)]">{tx(c.contact.body) || t("contactBody")}</p>
              <WebsiteContactForm view={view} t={t} preview={preview} compact />
            </div>
          ) : null}

          <footer className={`${caps} flex flex-wrap justify-center gap-x-4 gap-y-1 border-t border-[var(--w-line)] px-6 py-5 text-[12px] text-[var(--w-muted)]`}>
            <span>
              © {year} {studio.name}
            </span>
            <WLink href="/terminos" preview={preview}>{t("terms")}</WLink>
            <WLink href="/privacidad" preview={preview}>{t("privacy")}</WLink>
          </footer>
        </div>
      </div>
    </div>
  );
}
