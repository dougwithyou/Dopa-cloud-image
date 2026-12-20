"use client";

import Link from "next/link";
import { useRef } from "react";
import { MenuIcon, XIcon } from "@/components/icons";
import { LanguageSwitch } from "@/components/language-switch";

/** Menú del teléfono: botón redondo que abre las secciones (se cierra al elegir). */
export function MobileMenu({
  links,
  signIn,
  label,
  closeLabel,
}: {
  links: { href: string; label: string }[];
  signIn: string;
  label: string;
  closeLabel: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => ref.current?.removeAttribute("open");
  return (
    <details ref={ref} className="group relative lg:hidden">
      <summary
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06)] [&::-webkit-details-marker]:hidden"
        aria-label={label}
      >
        <MenuIcon className="h-5 w-5 group-open:hidden" />
        <XIcon className="hidden h-5 w-5 group-open:block" />
        <span className="sr-only group-open:hidden">{label}</span>
        <span className="sr-only hidden group-open:inline">{closeLabel}</span>
      </summary>
      <nav className="absolute top-14 right-0 z-40 w-64 rounded-[26px] bg-white p-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.35)]">
        {links.map((l) => (
          <a key={l.href} href={l.href} onClick={close} className="block rounded-2xl px-4 py-3 text-[15px] hover:bg-dash-bg">
            {l.label}
          </a>
        ))}
        <div className="mt-1 flex items-center justify-between border-t border-black/5 px-4 pt-3 pb-2 text-sm text-neutral-600">
          <Link href="/login" className="font-medium text-neutral-950">
            {signIn}
          </Link>
          <LanguageSwitch localizedUrls />
        </div>
      </nav>
    </details>
  );
}
