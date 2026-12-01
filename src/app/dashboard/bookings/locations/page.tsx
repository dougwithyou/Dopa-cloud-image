import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { SubmitButton } from "@/components/submit-button";
import { CreateLocationForm, EditLocation } from "@/components/bookings/location-forms";
import { MapPinIcon } from "@/components/icons";
import { deleteLocation, setLocationActive } from "../actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.locations.meta };
}

export default async function LocationsPage() {
  const { supabase } = await requireCreator();
  const l = (await getI18n()).t.bookings.locations;
  const [{ data: locations }, { data: slots }] = await Promise.all([
    supabase.from("locations").select("*").order("created_at"),
    supabase.from("availability_slots").select("location_id").gt("start_time", new Date().toISOString()),
  ]);
  const slotCount = new Map<string, number>();
  for (const s of slots ?? []) slotCount.set(s.location_id, (slotCount.get(s.location_id) ?? 0) + 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {l.title}
          {locations?.length ? <sup>({locations.length})</sup> : null}
        </h1>
        <p className="mt-2 max-w-xl text-neutral-500">{l.help}</p>
      </div>

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">{l.add}</h2>
        <CreateLocationForm />
      </section>

      {locations && locations.length > 0 ? (
        <ul className="space-y-3">
          {locations.map((loc) => (
            <li key={loc.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-dash-blue-soft">
                    <MapPinIcon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {loc.name}{" "}
                      <span className={`badge ${loc.is_active ? "bg-green-50 text-green-800" : "bg-neutral-100 text-neutral-500"}`}>
                        {loc.is_active ? l.active : l.inactive}
                      </span>
                    </p>
                    <p className="text-sm text-neutral-500">
                      {[loc.address, loc.city, loc.state].filter(Boolean).join(", ")}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">{l.slots(slotCount.get(loc.id) ?? 0)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <EditLocation location={loc} />
                  <form action={setLocationActive}>
                    <input type="hidden" name="id" value={loc.id} />
                    <input type="hidden" name="active" value={loc.is_active ? "false" : "true"} />
                    <SubmitButton className="btn-ghost text-sm">{loc.is_active ? l.deactivate : l.activate}</SubmitButton>
                  </form>
                  <form action={deleteLocation}>
                    <input type="hidden" name="id" value={loc.id} />
                    <SubmitButton className="btn-ghost text-sm text-red-600" confirm={l.confirmDelete}>
                      {l.delete}
                    </SubmitButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-neutral-500">{l.empty}</p>
      )}
    </div>
  );
}
