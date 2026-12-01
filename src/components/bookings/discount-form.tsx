"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { createDiscount } from "@/app/dashboard/bookings/landing-actions";

export function CreateDiscountForm({ landings }: { landings: { id: string; title: string }[] }) {
  const [state, action] = useActionState(createDiscount, null);
  const d = useI18n().t.bookings.discounts;
  const [type, setType] = useState<"percent" | "fixed">("percent");
  return (
    <form key={state?.message ?? "new"} action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="label">{d.code}</span>
          <input className="input uppercase" name="code" required maxLength={40} autoCapitalize="characters" placeholder="XMAS50" />
        </label>
        <label className="block">
          <span className="label">{d.type}</span>
          <select className="input" name="type" value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")}>
            <option value="percent">{d.percent}</option>
            <option value="fixed">{d.fixed}</option>
          </select>
        </label>
        <label className="block">
          <span className="label">{d.value} {type === "percent" ? "(%)" : "(USD)"}</span>
          <input className="input" name="value" type="number" min="0" max={type === "percent" ? 100 : undefined} step="0.01" required />
        </label>
        <label className="block">
          <span className="label">{d.expires}</span>
          <input className="input" name="expires" type="date" />
        </label>
        <label className="block">
          <span className="label">{d.maxUses}</span>
          <input className="input" name="maxUses" type="number" min="1" step="1" />
        </label>
        <label className="block">
          <span className="label">{d.promoParam}</span>
          <input className="input" name="promoParam" maxLength={60} autoCapitalize="none" />
        </label>
        <label className="block sm:col-span-3">
          <span className="label">{d.landing}</span>
          <select className="input" name="landingId" defaultValue="">
            <option value="">{d.anyLanding}</option>
            {landings.map((l) => (
              <option key={l.id} value={l.id}>{l.title}</option>
            ))}
          </select>
        </label>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{d.create}</SubmitButton>
    </form>
  );
}
