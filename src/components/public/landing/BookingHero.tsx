import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { FocalPoint } from '@/components/public/types';
import type { Availability } from '@/lib/landing/availability';
import type { TemplateOption } from '@/lib/landing/templates';
import { Photo } from './Photo';
import { DateChips, MonthCalendar, TimeSlots } from './BookingPickers';

export type HeroPhoto = { url: string | null; focal: FocalPoint | null };
export type HeroPrice = { current: string; original: string | null; people: string | null };

export type HeroLabels = {
  pickDate: string;
  bookOn: string;
  bookAt: string;
  pickTime: string;
  freeDates: string;
  spotsLeft: string;
  reserveSpot: string;
  chooseDate: string;
  includedTitle: string;
  session: string;
  withExtra: string;
  steps: { title: string; body: string }[];
  newbornCta: string;
  weekdays: string[];
};

export type HeroModel = {
  template: TemplateOption;
  /** El encabezado con el logo (ya armado para el fondo de esta portada). */
  header: ReactNode;
  eyebrow: string | null;
  headline: ReactNode;
  sub: string | null;
  primary: { href: string; label: string };
  secondary: { href: string; label: string } | null;
  photos: HeroPhoto[];
  price: HeroPrice | null;
  included: string[];
  extra: { name: string; price: string } | null;
  availability: Availability | null;
  bookHref: string;
  labels: HeroLabels;
  /** Vista previa del panel: los botones no navegan. */
  preview?: boolean;
};

const H1 = 'font-display leading-[1.03] tracking-[-0.03em] [overflow-wrap:anywhere]';
const BTN = 'inline-flex min-h-[50px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-7 font-body text-base font-semibold transition hover:opacity-90';

function Pic({ photo, className, priority, sizes = '(min-width: 1024px) 50vw, 100vw', alt = '' }: { photo?: HeroPhoto; className?: string; priority?: boolean; sizes?: string; alt?: string }) {
  return <Photo src={photo?.url} focal={photo?.focal} alt={alt} seed={0} className={className} priority={priority} sizes={sizes} />;
}

function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return <span className={cn('block font-body text-[13px] font-semibold uppercase tracking-[0.16em]', className)}>{children}</span>;
}

function Cta({ m, className }: { m: HeroModel; className?: string }) {
  return (
    <a href={m.preview ? undefined : m.primary.href} className={cn(BTN, 'bg-clay text-white', className)}>
      {m.primary.label}
    </a>
  );
}

function PriceTag({ price, className }: { price: HeroPrice; className?: string }) {
  return (
    <span className={cn('font-body', className)}>
      {price.original && <s className="mr-2 text-[0.7em] font-semibold opacity-60">{price.original}</s>}
      <b className="font-bold">{price.current}</b>
    </span>
  );
}

const Check = () => (
  <span aria-hidden className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-clay/15 text-[13px] font-bold text-clay">
    ✓
  </span>
);

/** Portada de la página de reserva: cada plantilla con su estructura y su forma de reservar. */
export function BookingHero({ m }: { m: HeroModel }) {
  switch (m.template.value) {
    case 'couples':
      return <CouplesHero m={m} />;
    case 'family':
      return <FamilyHero m={m} />;
    case 'quinceanera':
      return <QuinceHero m={m} />;
    case 'senior':
      return <SeniorHero m={m} />;
    case 'newborn':
      return <NewbornHero m={m} />;
    case 'engagement':
      return <EngagementHero m={m} />;
    case 'christmas':
      return <ChristmasHero m={m} />;
    case 'classic':
      return <ClassicHero m={m} />;
    default:
      return <GeneralHero m={m} />;
  }
}

/* General: foto a un lado, reserva al otro con los próximos días libres. */
function GeneralHero({ m }: { m: HeroModel }) {
  const days = m.availability?.days.length ? m.availability : null;
  return (
    <section className="bg-parchment text-ink">
      {m.header}
      <div className="grid gap-5 px-4 pb-10 md:px-8 lg:min-h-[min(78svh,760px)] lg:grid-cols-2 lg:gap-12 lg:px-12 lg:pb-12 lg:pt-4">
        <Pic photo={m.photos[0]} priority className="h-[330px] rounded-[18px] sm:h-[440px] lg:h-auto lg:rounded-[20px]" />
        <div className="flex flex-col justify-center gap-4 px-1 lg:gap-5">
          <Eyebrow className="text-clay">{m.eyebrow}</Eyebrow>
          <h1 className={cn(H1, 'text-[34px] sm:text-[44px] lg:text-[54px]')}>{m.headline}</h1>
          {m.sub && <p className="font-body text-base leading-relaxed text-ink/80 lg:text-lg">{m.sub}</p>}
          <div className="mt-1 flex flex-col gap-3.5 rounded-[18px] bg-parchment-dim p-4 sm:p-5">
            {(days || m.price) && (
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-body text-base font-semibold">{days ? m.labels.pickDate : m.labels.session}</span>
                {m.price && <PriceTag price={m.price} className="text-[26px]" />}
              </div>
            )}
            {days ? (
              <DateChips availability={days} bookHref={m.bookHref} preview={m.preview} cta={m.labels.bookOn} />
            ) : (
              <Cta m={m} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* Parejas: foto a pantalla completa, texto abajo y barra de reserva con el precio. */
function CouplesHero({ m }: { m: HeroModel }) {
  return (
    <section className="relative min-h-[640px] overflow-hidden bg-wine text-white h-[100svh] max-h-[1000px]">
      <Pic photo={m.photos[0]} priority sizes="100vw" className="absolute inset-0 h-full w-full" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.4)_0%,rgba(0,0,0,0)_25%,rgba(30,8,14,.78)_100%)]" />
      {m.header}
      <div className="absolute inset-x-5 bottom-[108px] flex max-w-[680px] flex-col gap-3 md:inset-x-8 lg:bottom-[132px] lg:left-12">
        <Eyebrow className="text-gold">{m.eyebrow}</Eyebrow>
        <h1 className={cn(H1, 'text-[44px] [--duo-color:var(--gold)] sm:text-[56px] lg:text-[72px]')}>{m.headline}</h1>
        {m.sub && <p className="font-body text-base text-white/90 lg:text-[19px]">{m.sub}</p>}
      </div>
      <div className="absolute inset-x-3 bottom-3.5 flex items-center justify-between gap-3 rounded-[18px] bg-white py-2.5 pl-4 pr-2.5 text-ink md:inset-x-8 lg:inset-x-12 lg:bottom-8 lg:py-4 lg:pl-6 lg:pr-4">
        <div className="flex min-w-0 flex-col font-body lg:flex-row lg:items-baseline lg:gap-8">
          {m.price && <PriceTag price={m.price} className="text-xl lg:text-[22px]" />}
          {m.price?.people && <span className="hidden text-[15px] text-ink/70 lg:inline">{m.price.people}</span>}
        </div>
        <Cta m={m} className="min-h-12 px-5 lg:px-7" />
      </div>
    </section>
  );
}

/* Familia: título centrado, collage de tres fotos, lo que incluye y el precio. */
function FamilyHero({ m }: { m: HeroModel }) {
  const [a, b, c] = [m.photos[0], m.photos[1] ?? m.photos[0], m.photos[2] ?? m.photos[0]];
  return (
    <section className="bg-parchment text-ink">
      {m.header}
      <div className="px-5 pt-2 md:px-8 lg:px-12 lg:text-center">
        <Eyebrow className="mb-3 text-clay">{m.eyebrow}</Eyebrow>
        <h1 className={cn(H1, 'mx-auto max-w-[820px] text-[36px] sm:text-[44px] lg:text-[54px]')}>{m.headline}</h1>
        {m.sub && <p className="mx-auto mt-3 max-w-[620px] font-body text-base text-ink/80 lg:text-lg">{m.sub}</p>}
      </div>
      <div className="grid grid-cols-[1.3fr_1fr] grid-rows-[150px_150px] gap-2 px-5 pt-5 sm:grid-rows-[200px_200px] md:px-8 lg:grid-cols-[1fr_1.4fr_1fr] lg:grid-rows-[300px] lg:gap-3.5 lg:px-12 lg:pt-7">
        <Pic photo={a} priority className="row-span-2 rounded-[14px] lg:order-2 lg:row-span-1 lg:rounded-[18px]" />
        <Pic photo={b} className="rounded-[14px] lg:order-1 lg:rounded-[18px]" />
        <Pic photo={c} className="rounded-[14px] lg:order-3 lg:rounded-[18px]" />
      </div>
      <div className="grid gap-5 px-5 py-6 md:px-8 lg:grid-cols-2 lg:gap-6 lg:px-12 lg:py-7">
        {m.included.length > 0 && (
          <ul className="grid content-center gap-2.5 font-body text-[15px] sm:grid-cols-2 lg:text-base" aria-label={m.labels.includedTitle}>
            {m.included.slice(0, 6).map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <Check />
                {item}
              </li>
            ))}
          </ul>
        )}
        <div className={cn('flex items-center justify-between gap-4 rounded-[18px] bg-white p-4 shadow-sm sm:px-6 sm:py-5', m.included.length === 0 && 'lg:col-span-2')}>
          <div className="font-body">
            {m.price && <PriceTag price={m.price} className="block text-[30px]" />}
            {m.price?.people && <span className="text-sm text-ink/70">{m.price.people}</span>}
          </div>
          <Cta m={m} />
        </div>
      </div>
    </section>
  );
}

/* Quinceañera: título, foto en arco y los paquetes para elegir. */
function QuinceHero({ m }: { m: HeroModel }) {
  return (
    <section className="bg-parchment text-ink">
      {m.header}
      <div className="grid gap-5 pb-10 lg:min-h-[min(80svh,780px)] lg:grid-cols-2 lg:gap-14 lg:px-12 lg:pb-12">
        <Pic photo={m.photos[0]} priority className="mx-10 h-[330px] rounded-t-[200px] rounded-b-[18px] sm:mx-auto sm:w-[420px] sm:h-[480px] lg:order-2 lg:mx-0 lg:h-auto lg:w-auto lg:rounded-t-[300px] lg:rounded-b-[20px]" />
        <div className="flex flex-col items-center justify-center gap-4 px-5 text-center md:px-8 lg:items-start lg:px-0 lg:text-left">
          <Eyebrow className="text-clay">{m.eyebrow}</Eyebrow>
          <h1 className={cn(H1, 'text-[36px] sm:text-[46px] lg:text-[58px]')}>{m.headline}</h1>
          {m.sub && <p className="font-body text-base leading-relaxed text-ink/80 lg:text-lg">{m.sub}</p>}
          {m.price && (
            <div className="mt-1 flex w-full gap-2 text-left sm:gap-3">
              <div className="flex flex-1 flex-col gap-1.5 rounded-[18px] border border-clay bg-clay p-4 text-white sm:p-5">
                <span className="font-body text-[15px] font-semibold">{m.labels.session}</span>
                <PriceTag price={m.price} className="text-[28px] lg:text-[30px]" />
                {m.price.people && <span className="font-body text-sm text-white/90">{m.price.people}</span>}
              </div>
              {m.extra && (
                <div className="flex flex-1 flex-col gap-1.5 rounded-[18px] border border-clay/20 bg-white p-4 sm:p-5">
                  <span className="font-body text-[15px] font-semibold">{m.labels.withExtra.replace('{name}', m.extra.name)}</span>
                  <span className="font-body text-[28px] font-bold lg:text-[30px]">+{m.extra.price}</span>
                </div>
              )}
            </div>
          )}
          <Cta m={m} className="w-full lg:w-auto" />
        </div>
      </div>
    </section>
  );
}

/* Senior: fondo oscuro, foto alta y horarios para tocar directo. */
function SeniorHero({ m }: { m: HeroModel }) {
  const days = m.availability?.days.length ? m.availability : null;
  return (
    <section className="bg-ink text-white">
      {m.header}
      <div className="grid gap-5 pb-10 lg:min-h-[min(80svh,780px)] lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:px-12 lg:pb-12">
        <Pic photo={m.photos[0]} priority className="mx-4 h-[330px] rounded-[18px] sm:h-[460px] lg:order-2 lg:mx-0 lg:h-auto lg:rounded-[20px]" />
        <div className="flex flex-col justify-center gap-4 px-5 md:px-8 lg:px-0">
          <Eyebrow className="text-gold">{m.eyebrow}</Eyebrow>
          <h1 className={cn(H1, 'text-[44px] uppercase tracking-[0.01em] [--duo-color:var(--gold)] sm:text-[60px] lg:text-[76px]')}>{m.headline}</h1>
          <p className="font-body text-base leading-relaxed text-white/80 lg:text-lg">
            {m.sub}
            {m.price && <> {m.price.current}.</>}
          </p>
          {days ? (
            <TimeSlots availability={days} bookHref={m.bookHref} preview={m.preview} heading={m.labels.pickTime} cta={m.labels.bookAt} />
          ) : (
            <a href={m.preview ? undefined : m.primary.href} className={cn(BTN, 'bg-gold text-ink sm:self-start')}>
              {m.primary.label}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/* Recién nacido: muy suave, con los pasos de la reserva (la fecha depende del nacimiento). */
function NewbornHero({ m }: { m: HeroModel }) {
  return (
    <section className="bg-parchment text-ink">
      {m.header}
      <div className="grid gap-5 pb-10 lg:min-h-[min(80svh,780px)] lg:grid-cols-2 lg:gap-12 lg:px-12 lg:pb-12">
        <Pic photo={m.photos[0]} priority className="mx-4 h-[280px] rounded-[24px] sm:h-[420px] lg:mx-0 lg:h-auto lg:rounded-[28px]" />
        <div className="flex flex-col justify-center gap-4 px-5 md:px-8 lg:px-0">
          <Eyebrow className="text-clay">{m.eyebrow}</Eyebrow>
          <h1 className={cn(H1, 'text-[32px] sm:text-[42px] lg:text-[52px]')}>{m.headline}</h1>
          <p className="font-body text-base leading-relaxed text-ink/80 lg:text-lg">
            {m.sub}
            {m.price && <> {m.price.current}.</>}
          </p>
          <ol className="flex flex-col gap-3.5 rounded-[22px] bg-white p-4 sm:p-[22px]">
            {m.labels.steps.map((s, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-parchment-dim font-body text-sm font-bold text-clay">{i + 1}</span>
                <span className="font-body">
                  <span className="block text-base font-semibold">{s.title}</span>
                  <span className="block text-sm text-ink/70">{s.body}</span>
                </span>
              </li>
            ))}
          </ol>
          <a href={m.preview ? undefined : m.primary.href} className={cn(BTN, 'bg-clay text-white sm:self-start')}>
            {m.labels.newbornCta}
          </a>
        </div>
      </div>
    </section>
  );
}

/* Compromiso: foto ancha arriba, texto en columna angosta y el calendario del mes. */
function EngagementHero({ m }: { m: HeroModel }) {
  const cal = m.availability?.month ? m.availability : null;
  return (
    <section className="bg-parchment text-ink">
      {m.header}
      <Pic photo={m.photos[0]} priority sizes="100vw" className="mx-4 h-[230px] rounded-2xl sm:h-[330px] md:mx-8 lg:mx-12 lg:h-[380px] lg:rounded-[18px]" />
      <div className="grid items-center gap-5 px-5 py-6 md:px-8 lg:grid-cols-2 lg:gap-12 lg:px-12 lg:py-8">
        <div className="flex flex-col gap-3.5">
          <Eyebrow className="text-clay">{m.eyebrow}</Eyebrow>
          <h1 className={cn(H1, 'text-[38px] sm:text-[44px] lg:text-[50px]')}>{m.headline}</h1>
          <p className="font-body text-base leading-relaxed text-ink/80 lg:text-[17px]">
            {m.sub}
            {m.price && <> {m.price.current}.</>}
          </p>
          {!cal && <Cta m={m} className="sm:self-start" />}
        </div>
        {cal && (
          <MonthCalendar availability={cal} bookHref={m.bookHref} preview={m.preview} cta={m.labels.bookOn} freeLabel={m.labels.freeDates} weekdays={m.labels.weekdays} />
        )}
      </div>
    </section>
  );
}

/* Navidad: verde pino, la foto como tarjeta navideña y los cupos que quedan. */
function ChristmasHero({ m }: { m: HeroModel }) {
  const a = m.availability;
  const days = a?.days ?? [];
  const range = days.length > 1 ? `${days[0].long} – ${days[days.length - 1].long}` : days[0]?.long;
  return (
    <section className="bg-ink text-parchment">
      {m.header}
      <div className="grid gap-6 pb-10 lg:min-h-[min(80svh,780px)] lg:grid-cols-2 lg:gap-14 lg:px-12 lg:pb-12">
        <figure className="mx-8 flex -rotate-[1.5deg] flex-col gap-3 rounded-[10px] bg-parchment p-2.5 pb-4 shadow-xl sm:mx-auto sm:w-[460px] lg:mx-0 lg:w-auto lg:p-4">
          <Pic photo={m.photos[0]} priority className="h-[250px] rounded-[4px] sm:h-[360px] lg:h-auto lg:min-h-[420px] lg:flex-1" />
          {m.eyebrow && <figcaption className="text-center font-display text-lg text-ink">{m.eyebrow}</figcaption>}
        </figure>
        <div className="flex flex-col justify-center gap-4 px-5 md:px-8 lg:px-0">
          <h1 className={cn(H1, 'text-[36px] [--duo-color:var(--gold)] sm:text-[46px] lg:text-[58px]')}>{m.headline}</h1>
          <p className="font-body text-base leading-relaxed text-parchment/85 lg:text-lg">
            {m.sub}
            {m.price && <> {m.price.current}.</>}
          </p>
          {a && a.totalFree > 0 && (
            <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3.5 font-body">
              <span className="text-[28px] font-bold leading-none">{a.totalFree}</span>
              <span className="text-[15px] text-parchment/85">
                {m.labels.spotsLeft}
                {range ? ` · ${range}` : ''}
              </span>
            </div>
          )}
          <a href={m.preview ? undefined : m.primary.href} className={cn(BTN, 'bg-clay text-white sm:self-start')}>
            {m.labels.reserveSpot}
          </a>
        </div>
      </div>
    </section>
  );
}

/* Foto completa (la página de reserva de siempre, arreglada). */
function ClassicHero({ m }: { m: HeroModel }) {
  const buttons = (
    <>
      <a href={m.preview ? undefined : m.primary.href} className={cn(BTN, 'bg-gold text-[#1c1b19]')}>
        {m.primary.label}
      </a>
      {m.secondary && (
        <a href={m.preview ? undefined : m.secondary.href} className={cn(BTN, 'border-[1.5px] border-current')}>
          {m.secondary.label}
        </a>
      )}
    </>
  );
  return (
    <section className="bg-parchment text-ink">
      <div className="relative h-[600px] overflow-hidden text-white sm:h-[min(88svh,760px)]">
        <Pic photo={m.photos[0]} priority sizes="100vw" className="absolute inset-0 h-full w-full" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.42)_0%,rgba(0,0,0,0)_22%,rgba(0,0,0,0)_42%,rgba(0,0,0,.75)_100%)]" />
        {m.header}
        <div className="absolute inset-x-5 bottom-6 flex flex-col gap-3 md:inset-x-8 lg:bottom-12 lg:left-12 lg:gap-4">
          <Eyebrow className="text-gold">{m.eyebrow}</Eyebrow>
          <h1 className={cn(H1, 'max-w-[780px] text-[38px] [--duo-color:var(--gold)] sm:text-[52px] lg:text-[68px]')}>{m.headline}</h1>
          {m.sub && <p className="max-w-[560px] font-body text-base text-white/90 lg:text-lg">{m.sub}</p>}
          <div className="mt-1.5 hidden gap-3 sm:flex">{buttons}</div>
        </div>
      </div>
      <div className="flex flex-col gap-2.5 p-5 sm:hidden">{buttons}</div>
    </section>
  );
}
