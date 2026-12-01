"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import type { BookingProductRow } from "@/types/database";
import { createProduct, deleteProduct, updateProduct } from "@/app/dashboard/bookings/landing-actions";
import { UploadButton } from "./editor/upload-button";

type Product = Pick<BookingProductRow, "id" | "name" | "name_es" | "description" | "description_es" | "price_cents" | "images">;

function Fields({ product }: { product?: Product }) {
  const x = useI18n().t.bookings.extras;
  const [image, setImage] = useState(product?.images?.[0]?.url ?? "");
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block">
        <span className="label">{x.nameEn}</span>
        <input className="input" name="name" required maxLength={160} defaultValue={product?.name ?? ""} />
      </label>
      <label className="block">
        <span className="label">{x.nameEs}</span>
        <input className="input" name="name_es" maxLength={160} defaultValue={product?.name_es ?? ""} />
      </label>
      <label className="block">
        <span className="label">{x.descriptionEn}</span>
        <textarea className="input" name="description" rows={2} maxLength={1000} defaultValue={product?.description ?? ""} />
      </label>
      <label className="block">
        <span className="label">{x.descriptionEs}</span>
        <textarea className="input" name="description_es" rows={2} maxLength={1000} defaultValue={product?.description_es ?? ""} />
      </label>
      <label className="block">
        <span className="label">{x.price}</span>
        <input
          className="input"
          name="price"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          required
          defaultValue={product ? (product.price_cents / 100).toString() : ""}
        />
      </label>
      <div>
        <span className="label">{x.photo}</span>
        <input type="hidden" name="image" value={image} />
        <div className="flex items-center gap-3">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-12 w-12 rounded-lg object-cover" />
          ) : null}
          <UploadButton folder="products" label={x.photo} onUploaded={setImage} onError={setError} />
        </div>
        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      </div>
    </div>
  );
}

export function CreateProductForm() {
  const [state, action] = useActionState(createProduct, null);
  const x = useI18n().t.bookings.extras;
  return (
    <form key={state?.message ?? "new"} action={action} className="space-y-4">
      <Fields />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{x.create}</SubmitButton>
    </form>
  );
}

export function EditProduct({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateProduct, null);
  const x = useI18n().t.bookings.extras;
  if (!open) {
    return (
      <button type="button" className="btn-ghost px-3 text-sm" onClick={() => setOpen(true)}>
        {x.edit}
      </button>
    );
  }
  return (
    <form action={action} className="mt-4 w-full space-y-4">
      <input type="hidden" name="id" value={product.id} />
      <Fields product={product} />
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton className="btn-primary">{x.save}</SubmitButton>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>{x.cancel}</button>
      </div>
    </form>
  );
}

export function DeleteProductButton({ id }: { id: string }) {
  const [state, action] = useActionState(deleteProduct, null);
  const x = useI18n().t.bookings.extras;
  return (
    <form action={action} className="contents">
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="btn-ghost px-3 text-sm text-red-600" confirm={x.confirmDelete}>{x.delete}</SubmitButton>
      {state?.error ? <p className="w-full text-xs text-red-600">{state.error}</p> : null}
    </form>
  );
}
