import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { productCopy } from "@/lib/bookings/pricing";
import { SubmitButton } from "@/components/submit-button";
import { CreateProductForm, DeleteProductButton, EditProduct } from "@/components/bookings/product-forms";
import { setProductActive } from "../landing-actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.extras.meta };
}

export default async function ExtrasPage() {
  const { supabase } = await requireCreator();
  const { t, locale } = await getI18n();
  const x = t.bookings.extras;
  const { data: products } = await supabase.from("booking_products").select("*").order("created_at");
  const money = (cents: number, currency: string) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {x.title}
          {products?.length ? <sup>({products.length})</sup> : null}
        </h1>
        <p className="mt-2 max-w-xl text-neutral-500">{x.help}</p>
      </div>

      {products?.length ? (
        <ul className="space-y-3">
          {products.map((p) => {
            const copy = productCopy(p, locale);
            return (
              <li key={p.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-4">
                  {p.images?.[0]?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.images[0].url} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  ) : (
                    <span className="h-14 w-14 rounded-xl bg-dash-yellow-soft" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {copy.name}{" "}
                      <span className={`badge ${p.is_active ? "bg-green-50 text-green-800" : "bg-neutral-100 text-neutral-500"}`}>
                        {p.is_active ? x.active : x.inactive}
                      </span>
                    </p>
                    <p className="text-sm text-neutral-500">{money(p.price_cents, p.currency)}{copy.description ? ` · ${copy.description}` : ""}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <EditProduct product={p} />
                    <form action={setProductActive}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="active" value={p.is_active ? "false" : "true"} />
                      <SubmitButton className="btn-ghost px-3 text-sm">{p.is_active ? x.deactivate : x.activate}</SubmitButton>
                    </form>
                    <DeleteProductButton id={p.id} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-neutral-500">{x.empty}</p>
      )}

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">{x.add}</h2>
        <CreateProductForm />
      </section>
    </div>
  );
}
