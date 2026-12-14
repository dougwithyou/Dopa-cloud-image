import Link from 'next/link';
import type { ReactNode } from 'react';

export function Footer({
  logo,
  tagline,
  legal,
}: {
  /** Logo del fotógrafo (más chico que arriba). */
  logo: ReactNode;
  tagline: string;
  /** Enlaces a los Términos y la Privacidad de la plataforma. */
  legal: { terms: string; privacy: string };
}) {
  return (
    <footer className="flex flex-col items-center justify-between gap-4 bg-ink px-[6vw] py-11 text-center font-body text-[13px] tracking-[0.02em] text-parchment/75 sm:flex-row sm:text-left">
      <span className="text-parchment">{logo}</span>
      {tagline && <span>{tagline}</span>}
      <span className="flex gap-4">
        <Link href="/terminos" className="hover:text-parchment">
          {legal.terms}
        </Link>
        <Link href="/privacidad" className="hover:text-parchment">
          {legal.privacy}
        </Link>
      </span>
    </footer>
  );
}
