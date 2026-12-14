"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { createLanding } from "@/app/dashboard/bookings/landing-actions";
import { slugify } from "@/lib/landing/slug";
import { TemplatePicker } from "./template-picker";
import type { BrandInfo } from "@/components/public/BrandMark";

export function NewLandingForm({ linkPrefix, brand }: { linkPrefix: string | null; brand: BrandInfo }) {
  const [state, action] = useActionState(createLanding, null);
  const l = useI18n().t.bookings.landings;
  const [template, setTemplate] = useState("general");
  const [headline, setHeadline] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <form action={action} className="space-y-4">
      <TemplatePicker name="template" value={template} onChange={setTemplate} brand={brand} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="headline">{l.headline}</label>
          <input
            className="input"
            id="headline"
            name="headline"
            maxLength={200}
            value={headline}
            onChange={(e) => {
              setHeadline(e.target.value);
              if (!touched) setSlug(slugify(e.target.value));
            }}
          />
        </div>
        <div>
          <label className="label" htmlFor="slug">{l.slug}</label>
          <input
            className="input"
            id="slug"
            name="slug"
            maxLength={80}
            autoCapitalize="none"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value.toLowerCase());
              setTouched(true);
            }}
          />
          <p className="mt-1 truncate text-xs text-neutral-500">
            {linkPrefix ? `${linkPrefix}/${slug || slugify(template)}` : l.slugHelp}
          </p>
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{l.create}</SubmitButton>
    </form>
  );
}
