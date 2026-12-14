import { platformMetadata } from "@/lib/studio-meta";

export const metadata = { ...platformMetadata, title: "Sin conexión", robots: { index: false, follow: false } };

/** Lo que abre la app instalada cuando no hay internet (el service worker la guarda). */
export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- ícono estático */}
      <img src="/icons/icon-192.png" alt="" width={64} height={64} className="rounded-2xl" />
      <h1 className="text-2xl font-semibold tracking-tight">Sin conexión · You&apos;re offline</h1>
      <p className="max-w-sm text-neutral-600">
        Revisa tu internet y vuelve a intentarlo. Check your connection and try again.
      </p>
      <a href="/dashboard" className="mt-2 inline-flex min-h-11 items-center rounded-full bg-neutral-950 px-6 font-semibold text-white">
        Reintentar · Retry
      </a>
    </main>
  );
}
