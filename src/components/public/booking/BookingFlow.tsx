'use client';

import { useState } from 'react';
import { useTranslations } from '@/lib/public-i18n';
import Link from 'next/link';
import type { AppLocale } from '@/components/public/types';
import type { AvailabilitySlot, DiscountType, Location, Product } from '@/components/public/types';
import type { PartySizeRule } from '@/lib/bookings/pricing';
import type { BookingStep, HoldResponse } from '@/components/public/booking/types';
import { formatDateTimeLabel } from '@/components/public/booking/format';
import { Stepper } from './Stepper';
import { LocationStep } from './LocationStep';
import { DateTimeStep } from './DateTimeStep';
import { ContactStep } from './ContactStep';
import { CheckoutStep } from './CheckoutStep';

export type CheckoutOffer = {
  /** Landing page list price, before any discount. */
  baseCents: number;
  /** What the session will actually be charged (after the auto/promo discount). */
  sessionCents: number;
  currency: string;
  /** Extras that can be added to the same payment. */
  products: Product[];
  /** The auto-applied discount (landing page code or ?promo=), if any. */
  discount: AppliedDiscount | null;
  /** Party-size pricing: base price covers included_people, extra people cost more. */
  people: PartySizeRule;
};

export type AppliedDiscount = { code: string; type: DiscountType; value: number; currency: string };

export function BookingFlow({
  locale,
  backHref,
  studioName,
  landingPageId,
  locations,
  initialPromo,
  offer,
  initialPick = null,
}: {
  locale: AppLocale;
  backHref: string;
  studioName: string;
  landingPageId: string;
  locations: Location[];
  initialPromo: string | null;
  offer: CheckoutOffer;
  /** Fecha (y hora) elegida en la portada de la página. */
  initialPick?: { locationId: string; date: string; slotId: string | null } | null;
}) {
  const t = useTranslations('booking');

  const pick = initialPick && locations.some((l) => l.id === initialPick.locationId) ? initialPick : null;
  const [step, setStep] = useState<BookingStep>(pick ? 'datetime' : 'location');
  const [locationId, setLocationId] = useState<string | null>(pick?.locationId ?? (locations.length === 1 ? locations[0].id : null));
  // La hora de la portada se elige una sola vez (al volver atrás, se elige a mano).
  const [pendingSlot, setPendingSlot] = useState<string | null>(pick?.slotId ?? null);
  const [slot, setSlot] = useState<AvailabilitySlot | null>(null);
  const [hold, setHold] = useState<HoldResponse | null>(null);
  const [dtRefreshToken, setDtRefreshToken] = useState(0);

  const selectedLocation = locations.find((l) => l.id === locationId) ?? null;

  return (
    <main className="min-h-screen bg-parchment px-[6vw] py-16">
      <Link
        href={backHref}
        className="mb-8 inline-block font-body text-xs font-semibold uppercase tracking-[0.14em] text-ink/50 hover:text-ink"
      >
        ← {studioName}
      </Link>

      <h1 className="sr-only">{t('title')}</h1>

      <Stepper
        current={step}
        labels={{
          location: t('steps.location'),
          datetime: t('steps.datetime'),
          contact: t('steps.contact'),
          checkout: t('steps.checkout'),
        }}
      />

      {(selectedLocation || slot) && step !== 'location' && (
        <div className="mb-8 flex flex-wrap gap-x-8 gap-y-1 border-b border-ink/10 pb-6 font-body text-sm text-ink/70">
          {selectedLocation && (
            <div>
              <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/40">
                {t('summary.location')}
              </span>
              {selectedLocation.name}
            </div>
          )}
          {slot && (
            <div>
              <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/40">
                {t('summary.when')}
              </span>
              {formatDateTimeLabel(slot.start_time, locale)}
            </div>
          )}
        </div>
      )}

      {step === 'location' && (
        <LocationStep
          locations={locations}
          selectedId={locationId}
          onSelect={setLocationId}
          onNext={() => locationId && setStep('datetime')}
        />
      )}

      {step === 'datetime' && locationId && (
        <DateTimeStep
          locationId={locationId}
          locale={locale}
          selectedSlotId={slot?.id ?? null}
          initialDate={pick?.date ?? null}
          autoSlotId={pendingSlot}
          refreshToken={dtRefreshToken}
          onSelect={(s) => {
            setPendingSlot(null);
            setSlot(s);
            setStep('contact');
          }}
          onBack={() => setStep('location')}
        />
      )}

      {step === 'contact' && slot && (
        <ContactStep
          landingPageId={landingPageId}
          slotId={slot.id}
          onBack={() => setStep('datetime')}
          onHoldCreated={(h) => {
            setHold(h);
            setStep('checkout');
          }}
          onConflict={() => {
            setSlot(null);
            setDtRefreshToken((n) => n + 1);
            setStep('datetime');
          }}
        />
      )}

      {step === 'checkout' && hold && (
        <CheckoutStep
          hold={hold}
          landingPageId={landingPageId}
          promoParam={initialPromo}
          locale={locale}
          offer={offer}
          onExpired={() => {
            setHold(null);
            setSlot(null);
            setDtRefreshToken((n) => n + 1);
            setStep('datetime');
          }}
        />
      )}
    </main>
  );
}
