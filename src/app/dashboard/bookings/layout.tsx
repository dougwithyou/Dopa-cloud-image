import { BookingsNav } from "@/components/bookings/bookings-nav";

export default function BookingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-8">
      <BookingsNav />
      {children}
    </div>
  );
}
