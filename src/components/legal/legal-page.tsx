import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { intlLocale } from "@/i18n/config";
import { APP_NAME, appUrl, portalGracePeriodDays } from "@/lib/env";
import { LEGAL_JURISDICTION, LEGAL_VERSION, legalFacts, type LegalFacts } from "@/lib/legal";

/** Convierte el correo de contacto en un enlace dentro del texto. */
function Text({ children, email }: { children: string; email: string }) {
  const parts = children.split(email);
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 ? (
            <a href={`mailto:${email}`} className="font-semibold text-neutral-900 underline underline-offset-2">
              {email}
            </a>
          ) : null}
        </span>
      ))}
    </>
  );
}

export async function legalContext() {
  const { t, locale } = await getI18n();
  const updated = new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${LEGAL_VERSION}T12:00:00Z`),
  );
  const facts: LegalFacts = legalFacts({
    app: APP_NAME,
    site: appUrl("/").replace(/^https?:\/\//, "").replace(/\/$/, ""),
    graceDays: portalGracePeriodDays(),
    updated,
    jurisdiction: LEGAL_JURISDICTION ? LEGAL_JURISDICTION[locale] : null,
  });
  return { t, facts };
}

/** Página de Términos o de Privacidad: índice, secciones y enlace al otro documento. */
export async function LegalPage({ doc }: { doc: "terms" | "privacy" }) {
  const { t, facts } = await legalContext();
  const L = t.legal;
  const content = doc === "terms" ? L.termsDoc(facts) : L.privacyDoc(facts);
  const other =
    doc === "terms" ? (
      <>
        {L.alsoPrivacy}{" "}
        <Link href="/privacidad" className="font-semibold text-neutral-900 underline underline-offset-2">
          {L.privacy}
        </Link>
        .
      </>
    ) : (
      <>
        {L.alsoTerms}{" "}
        <Link href="/terminos" className="font-semibold text-neutral-900 underline underline-offset-2">
          {L.terms}
        </Link>
        .
      </>
    );

  const toc = (
    <ol className="mt-3 space-y-2 text-sm text-neutral-600">
      {content.sections.map((s) => (
        <li key={s.id}>
          <a href={`#${s.id}`} className="block leading-snug hover:text-neutral-950">
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <article className="mx-auto w-full max-w-5xl">
      <header className="px-1 pb-8 sm:pb-10">
        <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">{L.updated(facts.updated)}</p>
        <h1 className="mt-3 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance text-neutral-950 sm:text-5xl">
          {content.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-pretty text-neutral-600 sm:text-lg">{content.lead}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[230px_1fr] lg:gap-10">
        {/* En el celular el índice va plegado; en computadora, fijo a la izquierda. */}
        <details className="card group p-4 lg:hidden">
          <summary className="cursor-pointer list-none text-sm font-semibold text-neutral-900">
            {L.contents}
            <span className="float-right text-neutral-400 transition-transform group-open:rotate-180" aria-hidden>
              ▾
            </span>
          </summary>
          {toc}
        </details>
        <nav aria-label={L.contents} className="card hidden p-5 lg:sticky lg:top-6 lg:block lg:self-start">
          <p className="text-sm font-semibold text-neutral-900">{L.contents}</p>
          {toc}
        </nav>

        <div className="card min-w-0 p-5 sm:p-8 lg:p-10">
          {content.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-6 border-b border-neutral-200 py-7 first:pt-0 last:border-0 last:pb-0">
              <h2 className="text-lg font-semibold tracking-[-0.01em] text-neutral-950 sm:text-xl">{s.title}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-pretty text-neutral-700">
                {s.paragraphs.map((p, i) => (
                  <p key={i}>
                    <Text email={facts.email}>{p}</Text>
                  </p>
                ))}
                {s.items ? (
                  <ul className="space-y-2 pl-1">
                    {s.items.map((item, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-dash-yellow" aria-hidden />
                        <span>
                          <Text email={facts.email}>{item}</Text>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>
          ))}
        </div>
      </div>

      <footer className="mt-8 flex flex-col gap-2 px-1 text-sm text-neutral-600 sm:flex-row sm:items-center sm:justify-between">
        <p>{other}</p>
        <p>
          {L.contact}{" "}
          <a href={`mailto:${facts.email}`} className="font-semibold text-neutral-900 underline underline-offset-2">
            {facts.email}
          </a>
        </p>
      </footer>
    </article>
  );
}
