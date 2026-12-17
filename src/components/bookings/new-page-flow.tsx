"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { SubmitButton } from "@/components/submit-button";
import { createWebsitePage } from "@/app/dashboard/bookings/website/actions";
import { KIND_TEMPLATES, type WebsiteTemplate } from "@/lib/website/content";
import { NewLandingForm } from "./new-landing-form";
import type { BrandInfo } from "@/components/public/BrandMark";
import { SampleSitePreview, TemplateCard } from "./template-picker";
import { UpgradeNote } from "./upgrade-note";

export type PageKind = "main" | "booking" | "bio";

const KIND_ICON: Record<PageKind, string> = { main: "⌂", booking: "◷", bio: "☰" };

/** Crear una página: primero el tipo, después la plantilla (todas con capturas reales). */
export function NewPageFlow({
  initialKind,
  existing,
  canAddBooking,
  bookingLimit,
  linkPrefix,
  brand,
}: {
  initialKind: PageKind;
  existing: { main: WebsiteTemplate | null; bio: WebsiteTemplate | null };
  canAddBooking: boolean;
  bookingLimit: number | null;
  linkPrefix: string | null;
  brand: BrandInfo;
}) {
  const { t, locale } = useI18n();
  const p = t.bookings.pages;
  const w = t.bookings.website;
  const [kind, setKind] = useState<PageKind>(initialKind);
  const defaultFor = (k: "main" | "bio") => existing[k] ?? KIND_TEMPLATES[k][0];
  const [template, setTemplate] = useState<WebsiteTemplate>(defaultFor(initialKind === "bio" ? "bio" : "main"));

  function pick(next: PageKind) {
    setKind(next);
    if (next !== "booking") setTemplate(defaultFor(next));
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="font-semibold">1. {p.step1}</h2>
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
          {(["main", "booking", "bio"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => pick(k)}
              className={`flex items-start gap-3 rounded-2xl border bg-white p-4 text-left transition ${kind === k ? "border-neutral-950 ring-2 ring-neutral-950" : "border-black/10 hover:border-black/30"}`}
            >
              <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-neutral-100 text-lg">{KIND_ICON[k]}</span>
              <span>
                <span className="block font-semibold">{p.kindCards[k].title}</span>
                <span className="mt-0.5 block text-sm text-neutral-500">{p.kindCards[k].desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {kind === "booking" ? (
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">2. {p.step2}</h2>
          {canAddBooking ? (
            <NewLandingForm linkPrefix={linkPrefix} brand={brand} />
          ) : (
            <UpgradeNote text={t.bookings.plan.landingLimit(bookingLimit ?? 0)} cta={t.bookings.plan.upgrade} />
          )}
        </section>
      ) : (
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">2. {p.step2}</h2>
          {existing[kind] ? (
            <p className="rounded-xl bg-neutral-100 px-4 py-3 text-sm text-neutral-600">
              {p.exists}{" "}
              <Link href={kind === "bio" ? "/dashboard/bookings/website?kind=bio" : "/dashboard/bookings/website"} className="font-semibold underline">
                {p.edit}
              </Link>
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup">
            {KIND_TEMPLATES[kind].map((key) => (
              <TemplateCard
                key={key}
                template={key}
                name={w.templates[key].name}
                desc={w.templates[key].desc}
                active={key === template}
                onClick={() => setTemplate(key)}
                selectedLabel={w.selected}
              />
            ))}
          </div>
          <SampleSitePreview template={template} />
          <form action={createWebsitePage} className="sticky bottom-24 flex justify-end lg:bottom-4">
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="template" value={template} />
            <SubmitButton className="btn-primary shadow-lg">
              {existing[kind] ? p.changeTemplate : kind === "bio" ? p.createBio : p.createMain} · {w.templates[template].name}
            </SubmitButton>
          </form>
        </section>
      )}
    </div>
  );
}
