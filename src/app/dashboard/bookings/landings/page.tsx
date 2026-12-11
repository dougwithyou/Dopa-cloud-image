import { redirect } from "next/navigation";

/** Las páginas de reserva ahora viven en Páginas, junto a la principal y el bio-site. */
export default function LandingsPage() {
  redirect("/dashboard/bookings/pages");
}
