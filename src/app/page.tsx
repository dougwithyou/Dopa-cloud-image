import { Fragment } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, homePathFor } from "@/lib/auth";
import { APP_NAME, appUrl } from "@/lib/env";
import { dashFont, headlineFont } from "@/lib/fonts";
import { FREE_GRACE_DAYS, PLANS, PLAN_IDS, PROMO_MONTHS, TRIAL_DAYS, formatAnnualMonthly, formatAnnualPrice, formatPrice, formatPromoPrice, type PlanId } from "@/lib/plans";
import { BillingIntervalToggle } from "@/components/billing-interval-toggle";
import { Folder, type FolderColor } from "@/components/dashboard/folder";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { ChipIcon, FloatingChip, SCREENS, ScreenCard, ScreenPhone, Shot, SquiggleLine, type Photo } from "@/components/landing/visuals";
import { ContractStepMock, GalleryStepMock, GradientRibbon, LandingStepMock, SlotsStepMock } from "@/components/landing/home-visuals";
import { ContractDraftDemo, PromptBuildDemo } from "@/components/landing/ai-demo";
import { MobileMenu } from "@/components/landing/mobile-menu";
import { PhotoFan } from "@/components/landing/photo-fan";
import { HowSteps } from "@/components/landing/how-steps";
import { ProcessWave } from "@/components/landing/process-wave";
import { SharedFolderMock } from "@/components/landing/content-visuals";
import { Reveal } from "@/components/public/landing/Reveal";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BagIcon,
  CalendarIcon,
  ChartIcon,
  CheckIcon,
  CreditCardIcon,
  GridIcon,
  LayersIcon,
  LinkIcon,
  MailIcon,
  PhoneIcon,
  ReceiptIcon,
  SignatureIcon,
  SparklesIcon,
  TypeIcon,
  UsersIcon,
} from "@/components/icons";
import { getI18n } from "@/i18n/server";
import { localizedPath } from "@/lib/seo";
import { PLATFORM_ICONS } from "@/lib/studio-meta";
import { publicPageMetadata } from "@/lib/seo-metadata";
import { getRegistrationMode } from "@/lib/growth/server";
import { FOUNDER_TRIAL_DAYS } from "@/lib/growth/program";

export async function generateMetadata() {
  const { t, locale } = await getI18n();
  return {
    ...publicPageMetadata("/", locale, { title: `${APP_NAME} · ${t.landing.title}`, description: t.landing.metaDescription }),
    icons: PLATFORM_ICONS,
  };
}

const NAV = [
  { href: "#funciones", key: "features" },
  { href: "#reservas", key: "bookings" },
  { href: "#ia", key: "ai" },
  { href: "#contenido", key: "content" },
  { href: "#como-funciona", key: "how" },
  { href: "#precios", key: "pricing" },
  { href: "#preguntas", key: "faq" },
] as const;

/** Colores de los pasos numerados y de los puntos de lista (marca). */
const DOT = ["bg-dash-yellow text-neutral-950", "bg-dash-blue text-white", "bg-white text-neutral-950", "bg-dash-gray text-neutral-950"];

/** Píldoras de la franja: degradados de la marca. */
const PILL_TONE = ["bg-dash-yellow text-neutral-950", "bg-neutral-950 text-white", "bg-dash-blue text-neutral-950", "bg-dash-yellow-soft text-neutral-950"];

/** Tarjetas de "Todo lo que incluye": ícono, color y si es nuevo. */
const FEATURE_CARDS = [
  { Icon: null, tone: "bg-neutral-950 text-white", isNew: false },
  { Icon: SignatureIcon, tone: "bg-dash-yellow text-neutral-950", isNew: true },
  { Icon: ReceiptIcon, tone: "bg-dash-blue text-neutral-950", isNew: true },
  { Icon: SparklesIcon, tone: "bg-dash-yellow text-neutral-950", isNew: true },
  { Icon: UsersIcon, tone: "bg-white text-neutral-950", isNew: true },
  { Icon: BagIcon, tone: "bg-dash-yellow-soft text-neutral-950", isNew: true },
  { Icon: LinkIcon, tone: "bg-dash-blue-soft text-neutral-950", isNew: false },
  { Icon: ChartIcon, tone: "bg-white text-neutral-950", isNew: true },
] as const;

const AUDIENCE_SHOTS: Photo[] = ["couple-smile-640x939", "creator-640x939", "team-640x939"];
const MARQUEE_SHOTS: Photo[] = ["family-autumn-240x240", "family-tree-240x240", "bride-240x240", "couple-240x240", "maternity-240x240"];

/** Precio visible solo con Mensual / solo con Anual (selector de la sección Precios). */
const PRICE_MONTHLY = "group-has-[#pricing-interval-year:checked]/billing:hidden";
const PRICE_YEARLY = "hidden group-has-[#pricing-interval-year:checked]/billing:block";

const PLAN_COLOR: Record<PlanId, FolderColor> = { entry: "gray", medium: "yellow", high: "blue" };

/** Ilustración de cada producto de la tienda: impresiones, canvas, photobook y tarjeta. */
function PrintVisual({ kind }: { kind: number }) {
  if (kind === 0) {
    return (
      <div className="relative mx-auto h-28 w-full max-w-[170px] sm:h-32" aria-hidden>
        <span className="absolute top-3 left-2 w-[55%] -rotate-6 bg-white p-1.5 pb-4 shadow-md">
          <Shot p="swing-480x600" className="aspect-[4/5]" />
        </span>
        <span className="absolute top-0 right-2 w-[55%] rotate-[5deg] bg-white p-1.5 pb-4 shadow-lg">
          <Shot p="forest-480x600" className="aspect-[4/5]" />
        </span>
      </div>
    );
  }
  if (kind === 1) {
    return (
      <div className="flex h-28 items-center justify-center sm:h-32" aria-hidden>
        <span className="block w-[72%] max-w-[150px] shadow-[6px_8px_0_rgb(0_0_0/0.18)]">
          <Shot p="couple-640x512" className="aspect-[5/4] border-[5px] border-black/10" />
        </span>
      </div>
    );
  }
  if (kind === 2) {
    return (
      <div className="flex h-28 items-center justify-center sm:h-32" aria-hidden>
        <span className="flex w-[86%] max-w-[180px] -rotate-3 gap-px rounded-md bg-white p-1.5 shadow-lg">
          <Shot p="bride-240x240" className="aspect-square flex-1 rounded-l-sm" />
          <span className="flex flex-1 flex-col gap-1 p-1">
            <Shot p="couple-smile-240x180" className="aspect-[4/3] w-full rounded-sm" />
            <span className="h-1 w-3/4 rounded-full bg-neutral-200" />
            <span className="h-1 w-1/2 rounded-full bg-neutral-200" />
          </span>
        </span>
      </div>
    );
  }
  return (
    <div className="relative flex h-28 items-center justify-center sm:h-32" aria-hidden>
      <span className="absolute h-[70%] w-[46%] max-w-[96px] translate-x-4 rotate-6 rounded-sm bg-white/70 shadow" />
      <span className="relative flex w-[46%] max-w-[96px] -rotate-3 flex-col gap-1 rounded-sm bg-white p-1.5 shadow-lg">
        <Shot p="baby-santa-480x600" className="aspect-[4/5] w-full" />
        <span className="mx-auto h-1 w-2/3 rounded-full bg-neutral-300" />
        <span className="mx-auto h-1 w-1/3 rounded-full bg-neutral-200" />
      </span>
    </div>
  );
}

/**
 * Segunda línea del titular: cada palabra se estira una vez al cargar (desfasadas
 * por índice con --d) y queda quieta, ancha y fina; el punto final en azul. Cada
 * palabra va en una caja de ancho fijo (copias invisibles de sus dos estados en
 * data-w) para que la línea no salte. Los lectores de pantalla leen el titular
 * completo desde el span sr-only del h1, así que esto va con aria-hidden.
 */
function HeadlineMoving({ text }: { text: string }) {
  const dot = text.endsWith(".");
  const words = (dot ? text.slice(0, -1) : text).split(" ");
  const step = 4.5 / words.length;
  return (
    <span className="home-headline-moving">
      {words.map((word, i) => {
        const last = i === words.length - 1;
        return (
          <Fragment key={i}>
            {i > 0 ? " " : null}
            <span className="home-headline-word" data-w={last && dot ? `${word}.` : word} style={{ "--d": `${-i * step}s` } as React.CSSProperties}>
              <span>
                {word}
                {last && dot ? <span className="home-headline-dot">.</span> : null}
              </span>
            </span>
          </Fragment>
        );
      })}
    </span>
  );
}

/** Pequeño cuadrado de color en una esquina, como acento. */
function Accent({ className }: { className: string }) {
  return <span className={`absolute h-3.5 w-3.5 rounded-[4px] ${className}`} aria-hidden />;
}

/** Fila que se desliza sola: el contenido va dos veces para que el bucle no se note. */
function MarqueeRow({ items, reverse = false, duration }: { items: React.ReactNode[]; reverse?: boolean; duration: string }) {
  return (
    <div className="overflow-hidden">
      <div className={`home-marquee ${reverse ? "reverse" : ""}`} style={{ "--marquee-duration": duration } as React.CSSProperties}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center gap-3 pr-3">
            {items}
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function Home() {
  const { supabase, user } = await getSession();
  if (user) redirect(await homePathFor(supabase, user));
  const graceDays = FREE_GRACE_DAYS;
  const [{ t, locale }, mode] = await Promise.all([getI18n(), getRegistrationMode()]);
  const L = t.landing;
  const G = t.growth.home;
  // Con lista de espera, cada "crear cuenta" lleva a /join.
  const waitlist = mode === "waitlist";
  const signupHref = waitlist ? localizedPath("/join", locale) : "/signup";
  const faqs = L.faqs(TRIAL_DAYS, graceDays, PROMO_MONTHS);
  // Mientras el acceso sea por invitación, todos los botones dicen lo mismo y explican qué pasa después.
  const cta = (label: string) => (waitlist ? G.join : label);
  const ctaNote = (tone: "light" | "dark" = "light") =>
    waitlist ? <p className={`mt-3 text-sm ${tone === "dark" ? "text-white/55" : "text-neutral-500"}`}>{G.ctaNote(FOUNDER_TRIAL_DAYS)}</p> : null;

  const pill = (label: string, i: number) => (
    <span key={`p${i}`} className={`rounded-full px-5 py-3 text-[15px] font-medium whitespace-nowrap sm:px-6 sm:text-lg ${PILL_TONE[i % PILL_TONE.length]}`}>
      {label}
    </span>
  );
  const photo = (n: number, key: string, rotate: string) => (
    <Shot key={key} p={MARQUEE_SHOTS[n % MARQUEE_SHOTS.length]} className={`h-14 w-14 shrink-0 rounded-2xl sm:h-16 sm:w-16 ${rotate}`} />
  );
  const half = Math.ceil(L.pills.length / 2);
  const rowA = L.pills.slice(0, half).flatMap((label, i) => [pill(label, i), ...(i % 2 === 1 ? [photo(i, `a${i}`, "-rotate-6")] : [])]);
  const rowB = L.pills.slice(half).flatMap((label, i) => [pill(label, i + 1), ...(i % 2 === 0 ? [photo(i + 3, `b${i}`, "rotate-6")] : [])]);
  // Cada fila lleva todas las frases (empezando en otro punto) para que el bucle llene la pantalla.
  const notNeededRow = (row: number) => {
    const items = L.notNeeded.items;
    return items.map((_, i) => {
      const item = items[(i + row * 3) % items.length];
      return (
        <span key={`${row}-${item}`} className="rounded-full border border-black/10 px-5 py-3 text-lg whitespace-nowrap text-neutral-400 sm:px-7 sm:py-4 sm:text-2xl">
          <span className="relative">
            {item}
            <span className="home-strike" style={{ transitionDelay: `${0.25 + row * 0.2 + (i % 3) * 0.08}s` }} />
          </span>
        </span>
      );
    });
  };

  // Datos estructurados: la app con sus planes y las preguntas frecuentes (resultados enriquecidos en Google).
  const pageUrl = appUrl(localizedPath("/", locale));
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: APP_NAME,
      url: pageUrl,
      description: L.metaDescription,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, iOS, Android",
      inLanguage: locale,
      offers: [
        { "@type": "Offer", name: t.labels.planName.free, price: "0", priceCurrency: "USD" },
        ...PLAN_IDS.map((id) => ({
          "@type": "Offer",
          name: t.labels.planName[id],
          price: (PLANS[id].priceCents / 100).toFixed(2),
          priceCurrency: "USD",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: (PLANS[id].priceCents / 100).toFixed(2),
            priceCurrency: "USD",
            unitCode: "MON",
          },
        })),
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: locale,
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <div className={`dash ${dashFont.variable} ${headlineFont.variable} min-h-dvh overflow-x-clip`}>
      <script
        type="application/ld+json"
        // JSON propio (sin datos de usuarios); "<" escapado para que no cierre el script.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      {/* Navegación flotante */}
      <header className="sticky top-0 z-30 border-b border-black/5 bg-dash-bg/85 backdrop-blur-md supports-[backdrop-filter]:bg-dash-bg/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <Link href={localizedPath("/", locale)} aria-label={APP_NAME} className="rounded-full bg-white py-2.5 pr-4 pl-3.5 whitespace-nowrap shadow-[0_0_0_1px_rgb(0_0_0/0.06)]">
            <Logo markClassName="h-6 w-6" bare />
          </Link>
          <nav className="hidden items-center gap-0.5 rounded-full bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] lg:flex" aria-label={L.navLabel}>
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-sm whitespace-nowrap text-neutral-600 transition hover:bg-dash-bg hover:text-neutral-950 xl:px-4">
                {L.nav[n.key]}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="mr-1 hidden rounded-full bg-white px-3 py-2.5 text-neutral-600 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] xl:block">
              <LanguageSwitch localizedUrls />
            </span>
            <Link href="/login" className="btn-secondary hidden px-4 whitespace-nowrap md:inline-flex">
              {L.signIn}
            </Link>
            <Link href={signupHref} className="inline-flex h-11 items-center rounded-full bg-dash-yellow px-4 text-sm font-semibold whitespace-nowrap text-neutral-950 transition hover:brightness-95 sm:px-5">
              {cta(L.tryFree)}
            </Link>
            <MobileMenu
              links={NAV.map((n) => ({ href: n.href, label: L.nav[n.key] }))}
              signIn={L.signIn}
              label={L.menu}
              closeLabel={L.closeMenu}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-5 sm:space-y-6">
        {/* Portada */}
        <section className="relative overflow-hidden rounded-[36px] bg-neutral-950 px-5 pt-12 text-white sm:px-10 sm:pt-20">
          <GradientRibbon className="absolute top-[52%] -left-40 w-[720px] opacity-35 sm:top-[46%] sm:-left-24 sm:w-[1100px]" />
          <div className="relative mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border-2 border-white/25 bg-neutral-950 px-4 py-1.5 text-xs font-semibold sm:text-sm">
              <SparklesIcon className="h-4 w-4 text-dash-yellow" /> {L.hero.badge}
            </span>
            <h1 className="home-headline mt-6 text-[min(2.85rem,11.2vw)] sm:text-7xl lg:text-[5.5rem]">
              {/* Lo primero del H1 dice qué es y para quién (Google lo lee como tema de la página). */}
              <span className="mb-5 block font-sans text-xs font-semibold tracking-[0.12em] text-white/60 uppercase sm:text-sm sm:tracking-[0.18em]">{L.hero.kicker}</span>
              <span className="sr-only">{`${L.hero.titleA} ${L.hero.titleB}`}</span>
              <span aria-hidden="true">
                <span className="home-headline-still">{L.hero.titleA}</span>
                <HeadlineMoving text={L.hero.titleB} />
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-white/70">{L.hero.lead}</p>
            <form action={signupHref} method="get" className="mx-auto mt-8 flex max-w-md items-center gap-2 rounded-full border-2 border-dash-yellow bg-neutral-950 p-1.5">
              <label htmlFor="hero-email" className="sr-only">
                {L.hero.emailLabel}
              </label>
              <input
                id="hero-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder={L.hero.emailPlaceholder}
                className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-[16px] text-white placeholder:text-white/45 focus:outline-none"
              />
              <button type="submit" className="shrink-0 rounded-full bg-white px-5 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-dash-yellow">
                {cta(L.hero.cta)}
              </button>
            </form>
            <p className="mt-4 text-sm text-white/50">{waitlist ? G.heroNote(FOUNDER_TRIAL_DAYS) : L.hero.note(TRIAL_DAYS)}</p>
          </div>

          <div className="relative mx-auto mt-12 h-[290px] max-w-4xl sm:mt-16 sm:h-[470px]">
            <PhotoFan className="h-full" />
            <FloatingChip className="home-float absolute top-[6%] left-0 z-20 text-neutral-950 sm:left-[6%]">
              <ChipIcon kind="check" /> {L.hero.chips.booked}
            </FloatingChip>
            <FloatingChip tone="dark" className="home-float home-float-2 absolute top-[40%] right-0 z-20 ring-1 ring-white/15 sm:right-[6%]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-dash-blue text-white">
                <SignatureIcon className="h-4 w-4" />
              </span>
              {L.hero.chips.signed}
            </FloatingChip>
            <FloatingChip className="home-float home-float-3 absolute bottom-[22%] left-[8%] z-20 text-neutral-950 sm:left-[22%]">
              <ChipIcon kind="download" /> {L.hero.chips.delivered}
            </FloatingChip>
          </div>
        </section>

        {/* Franja de funciones y frase */}
        <section className="overflow-hidden rounded-[36px] bg-white py-12 sm:py-16">
          <ul className="sr-only">
            {L.pills.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="home-fade-x space-y-3" aria-hidden>
            <MarqueeRow items={rowA} duration="46s" />
            <MarqueeRow items={rowB} duration="52s" reverse />
          </div>
          <Reveal className="mx-auto mt-12 max-w-2xl px-5 text-center sm:mt-16">
            <h2 className="text-5xl leading-[1] font-semibold tracking-[-0.045em] sm:text-7xl">
              {L.statement.titleA}
              <br />
              <span className="text-neutral-400">{L.statement.titleB}</span>
            </h2>
            <p className="mx-auto mt-5 max-w-md text-neutral-600">{L.statement.lead}</p>
            <Link href={signupHref} className="btn-primary mt-8 px-7 py-3.5 text-base">
              {cta(L.statement.cta)} <ArrowRightIcon className="h-4 w-4" />
            </Link>
            {ctaNote()}
          </Reveal>
        </section>

        {/* Cómo funciona: al bajar se activa cada paso y cambia su ilustración */}
        <section id="como-funciona" className="relative scroll-mt-24 overflow-clip rounded-[36px] bg-neutral-950 px-5 pt-12 pb-6 text-white sm:px-10 sm:pt-16">
          <SquiggleLine className="absolute -right-32 -bottom-28 w-[560px] text-white/[0.06]" />
          <div className="relative max-w-2xl">
            <h2 className="text-5xl leading-[1] font-semibold tracking-[-0.045em] sm:text-6xl">{L.how.title}</h2>
            <p className="mt-4 max-w-md text-white/60">{L.how.lead}</p>
          </div>
          <HowSteps
            steps={L.how.steps}
            dots={DOT}
            visuals={[
              <div key="landing" className="relative -rotate-2 scale-[0.86] sm:scale-100">
                <LandingStepMock text={L.mock.steps} />
                <FloatingChip className="absolute -top-5 -right-5 text-neutral-950">
                  <ChipIcon kind="check" /> {L.mock.published}
                </FloatingChip>
              </div>,
              <div key="slots" className="relative rotate-2 scale-[0.86] sm:scale-100">
                <SlotsStepMock text={L.mock.steps} />
                <FloatingChip className="absolute -bottom-6 -left-3 text-neutral-950">
                  <ChipIcon kind="check" /> {L.hero.chips.booked}
                </FloatingChip>
              </div>,
              <div key="contract" className="relative -rotate-1 scale-[0.86] sm:scale-100">
                <ContractStepMock text={L.mock.steps} />
                <FloatingChip tone="dark" className="absolute -top-9 -right-4 ring-1 ring-white/15">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-dash-blue text-white">
                    <SignatureIcon className="h-4 w-4" />
                  </span>
                  {L.hero.chips.signed}
                </FloatingChip>
              </div>,
              <div key="gallery" className="relative rotate-2 scale-[0.86] sm:scale-100">
                <GalleryStepMock text={L.mock.steps} />
                <FloatingChip className="absolute -bottom-8 -left-6 text-neutral-950">
                  <ChipIcon kind="download" /> {L.hero.chips.delivered}
                </FloatingChip>
              </div>,
            ]}
          />
        </section>

        {/* Reservas: encabezado, teléfono y el recorrido en onda */}
        <section id="reservas" className="relative scroll-mt-24 overflow-hidden rounded-[36px] bg-white px-5 py-12 sm:px-10 sm:py-16">
          <Accent className="top-6 right-6 bg-dash-blue" />
          <div className="relative grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-x-12">
            <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
              <span className="inline-flex items-center gap-2 rounded-full bg-dash-yellow px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-neutral-950 uppercase">
                <CreditCardIcon className="h-3.5 w-3.5" /> {L.bookings.tag}
              </span>
              <h2 className="mt-5 text-5xl leading-[1] tracking-[-0.04em] sm:text-6xl">
                {L.bookings.titleA}
                <br />
                <span className="font-semibold">{L.bookings.titleB}</span>
              </h2>
              <p className="mt-5 max-w-md text-neutral-600">{L.bookings.lead}</p>
            </div>
            <div className="lg:col-span-2 lg:row-start-3 lg:mt-6">
              <ProcessWave
                steps={L.bookings.points.map((point, i) => {
                  const Icon = [CalendarIcon, CreditCardIcon, BagIcon, MailIcon, ChartIcon][i % 5];
                  return {
                    ...point,
                    icon: <Icon className="h-[17px] w-[17px]" />,
                    tone: ["bg-dash-yellow text-neutral-950", "bg-dash-blue text-neutral-950", "bg-neutral-950 text-white"][i % 3],
                  };
                })}
              />
            </div>
            <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
              <Link href={signupHref} className="btn-primary py-3.5">
                {cta(L.bookings.cta)} <ArrowRightIcon className="h-4 w-4" />
              </Link>
              {ctaNote()}
            </div>
            <Reveal className="relative mx-auto h-[540px] w-full max-w-[440px] overflow-hidden rounded-[30px] bg-dash-bg sm:h-[580px] lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <SquiggleLine className="absolute -top-10 -right-40 w-[520px] text-white" />
              <ScreenPhone screen={SCREENS.booking} locale={locale} alt={L.screensAlt.booking} className="absolute top-8 left-[8%] w-[56%] min-w-[200px] max-w-[250px] -rotate-2" />
              <ScreenCard screen={SCREENS.invoice} locale={locale} alt={L.screensAlt.invoice} className="absolute top-[24%] right-3 w-[46%] max-w-[200px] rotate-3" />
              <FloatingChip className="absolute bottom-5 left-3">
                <ChipIcon kind="check" /> {L.hero.chips.booked}
              </FloatingChip>
            </Reveal>
          </div>
        </section>

        {/* IA: la página de reserva y el contrato, escritos a partir de un prompt */}
        <section id="ia" className="relative scroll-mt-24 overflow-hidden rounded-[36px] bg-neutral-950 px-5 py-12 text-white sm:px-10 sm:py-16">
          <SquiggleLine className="absolute -top-24 -left-40 w-[560px] text-white/[0.06]" />
          <GradientRibbon className="absolute -right-[360px] -bottom-[260px] w-[760px] opacity-20" />
          <p className="sr-only">{L.ai.srSummary}</p>
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-dash-yellow px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-neutral-950 uppercase">
              <SparklesIcon className="h-3.5 w-3.5" /> {L.ai.tag}
            </span>
            <h2 className="mt-5 text-5xl leading-[1] tracking-[-0.04em] sm:text-6xl">
              {L.ai.titleA}
              <br />
              <span className="font-semibold">{L.ai.titleB}</span>
            </h2>
            <p className="mt-5 max-w-lg text-white/60">{L.ai.lead}</p>
          </div>

          {[
            { block: L.ai.landing, dot: "bg-dash-yellow text-neutral-950", demo: <PromptBuildDemo text={L.ai.demo} /> },
            {
              block: L.ai.contract,
              dot: "bg-dash-blue text-neutral-950",
              demo: <ContractDraftDemo text={{ ...L.ai.demo, promptLabel: L.ai.demo.contractLabel }} />,
            },
          ].map(({ block, dot, demo }, i) => (
            <div key={block.title} className="relative mt-12 grid items-center gap-8 sm:mt-16 lg:grid-cols-2 lg:gap-14">
              <Reveal className={i === 1 ? "lg:order-2" : ""}>
                <h3 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">{block.title}</h3>
                <p className="mt-3 max-w-md text-white/60">{block.text}</p>
                <ul className="mt-6 space-y-3 text-[15px]">
                  {block.points.map((point) => (
                    <li key={point} className="flex items-center gap-3">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${dot}`}>
                        <CheckIcon className="h-3.5 w-3.5" />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </Reveal>
              <div className={`mx-auto w-full max-w-[440px] ${i === 1 ? "lg:order-1" : ""}`}>{demo}</div>
            </div>
          ))}

          <div className="relative mt-12 flex flex-col items-start gap-5 border-t border-white/10 pt-8 sm:mt-16 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex max-w-lg items-start gap-2 text-sm text-white/55">
              <SparklesIcon className="mt-0.5 h-4 w-4 shrink-0 text-dash-yellow" /> {L.ai.note}
            </p>
            <Link
              href={signupHref}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3.5 text-[15px] font-semibold text-neutral-950 transition hover:bg-dash-yellow"
            >
              {cta(L.ai.cta)} <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Contenido para redes: la carpeta de siempre frente al feed que recibe el cliente */}
        <section id="contenido" className="relative scroll-mt-24 overflow-hidden rounded-[36px] bg-dash-blue px-5 py-12 text-neutral-950 sm:px-10 sm:py-16">
          <SquiggleLine className="absolute -right-40 -bottom-28 w-[620px] text-white/15" />
          <p className="sr-only">{L.content.srSummary}</p>
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-white uppercase">
              <GridIcon className="h-3.5 w-3.5" /> {L.content.tag}
            </span>
            <h2 className="mt-5 text-5xl leading-[1] tracking-[-0.04em] sm:text-6xl">
              <span className="text-neutral-950/55">{L.content.titleA}</span>
              <br />
              <span className="font-semibold">{L.content.titleB}</span>
            </h2>
            <p className="mt-5 max-w-xl text-neutral-950/75">{L.content.lead}</p>
          </div>

          <div className="relative mt-10 grid items-center gap-10 sm:mt-14 lg:grid-cols-[1fr_auto_1.1fr] lg:gap-8">
            <Reveal>
              <p className="mb-3 text-xs font-semibold tracking-[0.12em] text-neutral-950/60 uppercase">{L.content.before.label}</p>
              <SharedFolderMock
                title={L.content.before.title}
                files={L.content.before.files}
                doubts={L.content.before.doubts}
                className="max-w-[420px] -rotate-1 opacity-90 grayscale"
              />
            </Reveal>
            <span className="mx-auto flex h-12 w-12 rotate-90 items-center justify-center rounded-full bg-white lg:rotate-0" aria-hidden>
              <ArrowRightIcon className="h-5 w-5" />
            </span>
            <div className="relative">
              <p className="mb-3 text-xs font-semibold tracking-[0.12em] text-neutral-950/60 uppercase">{L.content.after.label}</p>
              <div className="relative mx-auto w-fit pr-10 sm:pr-24">
                <ScreenPhone screen={SCREENS.feed} locale={locale} alt={L.screensAlt.feed} className="w-[230px] sm:w-[260px]" />
                <ScreenCard screen={SCREENS.feedCal} locale={locale} alt={L.screensAlt.feedCal} className="absolute top-28 right-0 w-[160px] rotate-3 sm:w-[210px]" />
              </div>
            </div>
          </div>

          <div className="relative mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {L.content.points.map((point, i) => {
              const Icon = [TypeIcon, LayersIcon, CalendarIcon, PhoneIcon][i];
              return (
                <div key={point.title} className="rounded-[26px] bg-white p-5">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full ${i % 2 ? "bg-dash-yellow" : "bg-dash-blue-soft"}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-lg leading-tight font-semibold tracking-tight">{point.title}</h3>
                  <p className="mt-1.5 text-sm text-neutral-600">{point.text}</p>
                </div>
              );
            })}
          </div>

          <div className="relative mt-10 flex justify-start">
            <Link
              href={signupHref}
              className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-white hover:text-neutral-950"
            >
              {cta(L.content.cta)} <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Todo lo que incluye */}
        <section id="funciones" className="scroll-mt-24 rounded-[36px] bg-white px-5 py-12 sm:px-10 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-5xl leading-[1] font-semibold tracking-[-0.045em] sm:text-6xl">{L.features.title}</h2>
            <p className="mt-4 text-neutral-500">{L.features.lead}</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {L.features.cards.map((card, i) => {
              const { Icon, tone, isNew } = FEATURE_CARDS[i];
              if (i === 0) {
                return (
                  <div key={card.title} className={`relative flex min-h-[500px] flex-col overflow-hidden rounded-[30px] p-6 sm:col-span-2 sm:min-h-[420px] lg:row-span-2 ${tone}`}>
                    <h3 className="text-3xl leading-tight font-semibold tracking-tight">{card.title}</h3>
                    <p className="mt-2 max-w-sm text-sm text-white/70">{card.text}</p>
                    <ul className="mt-4 space-y-2 text-sm">
                      {card.points.map((p) => (
                        <li key={p} className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-dash-yellow text-neutral-950">
                            <CheckIcon className="h-3 w-3" />
                          </span>
                          {p}
                        </li>
                      ))}
                    </ul>
                    <ScreenPhone screen={SCREENS.gallery} locale={locale} alt={L.screensAlt.gallery} className="absolute -right-6 -bottom-44 w-[52%] max-w-[250px] min-w-[180px] rotate-6 sm:-bottom-32" />
                  </div>
                );
              }
              return (
                <div
                  key={card.title}
                  className={`flex min-h-[190px] flex-col justify-between rounded-[30px] p-6 sm:min-h-[230px] ${i === 7 ? "sm:col-span-2" : ""} ${
                    tone === "bg-white text-neutral-950" ? "bg-dash-bg text-neutral-950" : tone
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    {Icon ? <Icon className="h-8 w-8" /> : null}
                    {isNew ? (
                      <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold tracking-[0.1em] text-neutral-950 uppercase">{L.features.new}</span>
                    ) : null}
                  </div>
                  <div className="mt-6 sm:mt-8">
                    <h3 className="text-xl leading-tight font-semibold tracking-tight">{card.title}</h3>
                    <p className="mt-2 text-sm opacity-75">{card.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Lo que ya no necesitas: filas que se deslizan y frases que se tachan al aparecer */}
        <Reveal className="overflow-hidden rounded-[36px] bg-white py-14 sm:py-20">
          <ul className="sr-only">
            {L.notNeeded.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="home-fade-x space-y-3" aria-hidden>
            <MarqueeRow items={notNeededRow(0)} duration="55s" />
            <MarqueeRow items={notNeededRow(1)} duration="65s" reverse />
          </div>
          <h2 className="my-8 px-5 text-center text-4xl font-semibold tracking-[-0.04em] sm:my-10 sm:text-6xl">{L.notNeeded.title}</h2>
          <div className="home-fade-x" aria-hidden>
            <MarqueeRow items={notNeededRow(2)} duration="60s" />
          </div>
        </Reveal>

        {/* Tienda de impresiones (galerías de fotos) */}
        <section id="impresiones" className="relative scroll-mt-24 overflow-hidden rounded-[36px] bg-white px-5 py-10 sm:px-10 sm:py-14">
          <SquiggleLine className="absolute -bottom-28 -left-32 w-[520px] text-dash-bg" />
          <Accent className="top-6 right-6 bg-dash-blue" />
          <div className="relative grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-dash-yellow px-3 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase">
                <BagIcon className="h-3.5 w-3.5" /> {L.prints.tag}
              </span>
              <h2 className="mt-5 text-5xl leading-[1.02] tracking-[-0.035em] sm:text-6xl">
                {L.prints.titleA}
                <br />
                <span className="font-semibold">{L.prints.titleB}</span>
              </h2>
              <p className="mt-5 max-w-md text-neutral-600">{L.prints.lead}</p>
              <ol className="mt-6 space-y-3">
                {L.prints.points.map((point, i) => (
                  <li key={point} className="flex items-start gap-3 text-sm">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                        ["bg-dash-yellow", "bg-dash-blue text-white", "bg-neutral-950 text-white"][i % 3]
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-neutral-700">{point}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link href={signupHref} className="btn-primary py-3">
                  {cta(L.prints.cta)} <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <span className="text-xs text-neutral-500">{L.prints.note}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {L.prints.products.map((product, i) => (
                <div
                  key={product.name}
                  className={`flex flex-col overflow-hidden rounded-[26px] p-4 sm:p-5 ${
                    ["bg-dash-yellow-soft", "bg-dash-blue-soft", "bg-neutral-950 text-white", "bg-dash-bg"][i]
                  }`}
                >
                  <PrintVisual kind={i} />
                  <p className="mt-4 text-lg leading-tight font-semibold tracking-tight">{product.name}</p>
                  <p className={`mt-0.5 text-xs ${i === 2 ? "text-white/65" : "text-neutral-600"}`}>{product.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Para quién */}
        <section className="relative rounded-[36px] bg-white px-5 py-10 sm:px-10 sm:py-14">
          <Accent className="bottom-6 left-6 bg-dash-yellow" />
          <div className="grid gap-8 lg:grid-cols-[1fr_2.2fr] lg:items-center">
            <div>
              <Logo markClassName="h-9 w-9" />
              <h2 className="mt-8 text-4xl leading-[1.05] tracking-[-0.03em] sm:text-5xl">{L.audience.title}</h2>
              <p className="mt-4 text-neutral-500">{L.audience.lead}</p>
            </div>
            <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
              {L.audiences.map((a, i) => (
                <div key={a.title} className="relative flex aspect-[3/4.4] w-[70vw] max-w-[280px] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[26px] p-5 text-white sm:w-auto sm:max-w-none">
                  <Shot p={AUDIENCE_SHOTS[i]} className="absolute inset-0" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="relative">
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase backdrop-blur">{a.tag}</span>
                    <h3 className="mt-3 text-xl font-semibold tracking-tight">{a.title}</h3>
                    <p className="mt-1 text-sm text-white/80">{a.text}</p>
                    <Link href={signupHref} className="mt-4 inline-flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-xs font-semibold tracking-[0.1em] text-neutral-950 uppercase">
                      {cta(L.audience.cta)}
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-950">
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className="group/billing scroll-mt-24 rounded-[36px] bg-white px-5 py-10 sm:px-10 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="dash-title">
              {L.pricing.title}<sup>({PLAN_IDS.length + 1})</sup>
            </h2>
            <p className="max-w-sm text-neutral-500">
              {L.pricing.lead(TRIAL_DAYS, PROMO_MONTHS)}
            </p>
          </div>
          <div className="mt-8">
            <BillingIntervalToggle id="pricing-interval" />
          </div>
          <div className="mt-10 grid gap-x-5 gap-y-8 md:grid-cols-2 xl:grid-cols-4">
            <Folder
              color="gray"
              tab={<span className="rounded-full bg-white px-3 py-1 text-xs font-medium">{L.planTab.free}</span>}
            >
              <div className="flex h-full flex-col px-6 pt-3 pb-6">
                <p className="text-lg font-semibold">{t.labels.planName.free}</p>
                <p className="mt-2 text-5xl tracking-[-0.04em]">{t.labels.billing.freePrice}</p>
                <p className="mt-1 text-sm text-black/60">{t.labels.billing.freeForever}</p>
                <div className="folder-dots mt-5" />
                <ul className="mt-5 space-y-2.5 text-sm">
                  {t.labels.planHighlights.free.map((h) => (
                    <li key={h} className="flex items-start gap-2.5">
                      <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                        <CheckIcon className="h-3 w-3" />
                      </span>
                      {h}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <Link href={signupHref} className="btn-secondary w-full py-3">
                    {cta(L.pricing.freeCta)}
                  </Link>
                </div>
              </div>
            </Folder>
            {PLAN_IDS.map((id) => {
              const plan = PLANS[id];
              return (
                <Folder
                  key={id}
                  color={PLAN_COLOR[id]}
                  tab={<span className="rounded-full bg-white px-3 py-1 text-xs font-medium">{L.planTab[id]}</span>}
                >
                  <div className="flex h-full flex-col px-6 pt-3 pb-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-lg font-semibold">{t.labels.planName[id]}</p>
                      <span className={`rounded-full bg-black px-3 py-1 text-xs font-medium text-white ${PRICE_MONTHLY}`}>
                        {t.labels.planPromo.badge(PROMO_MONTHS)}
                      </span>
                      <span className={`rounded-full bg-black px-3 py-1 text-xs font-medium text-white ${PRICE_YEARLY}`}>
                        {t.labels.billing.save}
                      </span>
                    </div>
                    <div className={PRICE_MONTHLY}>
                      <p className="mt-2 text-5xl tracking-[-0.04em]">
                        {formatPromoPrice(plan)}
                        <span className="text-base tracking-normal text-black/55">{L.pricing.perMonth}</span>
                      </p>
                      <p className="mt-1 text-sm text-black/60">{t.labels.planPromo.then(formatPrice(plan))}</p>
                    </div>
                    <div className={PRICE_YEARLY}>
                      <p className="mt-2 text-5xl tracking-[-0.04em]">
                        {formatAnnualPrice(plan)}
                        <span className="text-base tracking-normal text-black/55">{t.labels.billing.perYear}</span>
                      </p>
                      <p className="mt-1 text-sm text-black/60">{t.labels.billing.yearEquiv(formatAnnualMonthly(plan))}</p>
                    </div>
                    <div className="folder-dots mt-5" />
                    <ul className="mt-5 space-y-2.5 text-sm">
                      {[...t.labels.planHighlights[id], L.pricing.trial(TRIAL_DAYS)].map((h) => (
                        <li key={h} className="flex items-start gap-2.5">
                          <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                            <CheckIcon className="h-3 w-3" />
                          </span>
                          {h}
                        </li>
                      ))}
                    </ul>
                    <Link href={signupHref} className="btn-primary mt-8 py-3">
                      {cta(L.pricing.cta)}
                    </Link>
                  </div>
                </Folder>
              );
            })}
          </div>
          <p className={`mt-8 text-sm text-neutral-500 ${PRICE_MONTHLY}`}>
            {t.labels.planPromo.note(TRIAL_DAYS, PROMO_MONTHS)} {t.labels.planPromo.changeNote}
          </p>
          <p className={`mt-8 text-sm text-neutral-500 ${PRICE_YEARLY}`}>{t.labels.billing.yearNote}</p>
          {waitlist ? (
            <>
              <p className="mx-auto mt-3 w-fit rounded-full bg-dash-yellow-soft px-4 py-2 text-sm">{G.founderNote}</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">{G.ctaNote(FOUNDER_TRIAL_DAYS)}</p>
            </>
          ) : null}
        </section>

        {/* Preguntas frecuentes (cuadrícula numerada) */}
        <section id="preguntas" className="relative scroll-mt-24 overflow-hidden rounded-[36px] bg-white pt-10 sm:pt-14">
          <Accent className="top-6 right-6 bg-dash-blue" />
          <SquiggleLine className="absolute -right-32 bottom-[-120px] w-[520px] text-dash-bg" />
          <div className="relative px-5 text-center sm:px-10">
            <h2 className="text-4xl tracking-[-0.03em] sm:text-5xl">{L.faq.title}</h2>
            <p className="mt-3 text-neutral-500">{L.faq.lead}</p>
          </div>
          <dl className="relative mt-10 grid gap-px border-t border-black/10 bg-black/10 sm:grid-cols-2 lg:grid-cols-3">
            {faqs.map((f, i) => (
              <div key={f.q} className="bg-white px-5 py-7 sm:px-8">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    ["bg-dash-yellow", "bg-dash-blue text-white", "bg-neutral-950 text-white"][i % 3]
                  }`}
                >
                  {i + 1}
                </span>
                <dt className="mt-4 text-lg leading-snug font-medium">{f.q}</dt>
                <dd className="mt-2 text-sm text-neutral-500">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Llamado final */}
        <section className="relative overflow-hidden rounded-[36px] bg-neutral-950 px-6 pt-16 pb-44 text-center text-white sm:pt-24 sm:pb-56">
          <GradientRibbon className="absolute -bottom-[300px] left-1/2 w-[760px] -translate-x-1/2 opacity-90 sm:-bottom-[520px] sm:w-[1200px]" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-5xl leading-[1] font-semibold tracking-[-0.045em] sm:text-7xl">{L.final.title}</h2>
            <p className="mx-auto mt-5 max-w-md text-white/65">{waitlist ? G.finalLead(FOUNDER_TRIAL_DAYS) : L.final.lead(APP_NAME, TRIAL_DAYS)}</p>
            <Link href={signupHref} className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 text-base font-semibold text-neutral-950 transition hover:bg-dash-yellow">
              {cta(L.final.cta)} <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Pie: enlaces y el nombre en grande */}
      <footer className="overflow-hidden rounded-t-[36px] bg-neutral-950 px-5 pt-12 text-white sm:px-10">
        <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo markClassName="h-9 w-9" inverted />
            <p className="mt-4 max-w-xs text-sm text-white/60">{L.footer.tagline}</p>
          </div>
          <div>
            <p className="text-sm font-semibold">{L.footer.product}</p>
            <ul className="mt-4 space-y-3 text-sm text-white/60">
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="hover:text-white">
                    {L.nav[n.key]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">{L.footer.account}</p>
            <ul className="mt-4 space-y-3 text-sm text-white/60">
              <li>
                <Link href="/login" className="hover:text-white">
                  {L.footer.signIn}
                </Link>
              </li>
              <li>
                <Link href={signupHref} className="hover:text-white">
                  {waitlist ? G.waitlist : L.footer.signUp}
                </Link>
              </li>
              <li>
                <Link href={localizedPath("/ambassadors", locale)} className="hover:text-white">
                  {G.ambassadors}
                </Link>
              </li>
              <li className="flex items-center gap-3">
                <span>{L.footer.language}</span>
                <LanguageSwitch localizedUrls />
              </li>
            </ul>
          </div>
        </div>
        <p
          className="home-wordmark mx-auto mt-14 max-w-6xl text-center text-[16vw] leading-[0.85] font-semibold tracking-[-0.06em] whitespace-nowrap text-dash-bg lg:text-[11.5rem]"
          aria-hidden
        >
          {APP_NAME}
        </p>
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 py-8 text-sm text-white/45 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {APP_NAME}
          </p>
          <p className="flex gap-5">
            <Link href={localizedPath("/terminos", locale)} className="hover:text-white">
              {t.legal.termsShort}
            </Link>
            <Link href={localizedPath("/privacidad", locale)} className="hover:text-white">
              {t.legal.privacyShort}
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
