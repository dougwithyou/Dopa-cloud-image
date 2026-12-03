import Link from 'next/link';

export function Footer({
  studioName,
  tagline,
  legal,
}: {
  studioName: string;
  tagline: string;
  /** Enlaces a los Términos y la Privacidad de la plataforma. */
  legal: { terms: string; privacy: string };
}) {
  return (
    <footer className="flex flex-col items-center justify-between gap-3 bg-ink px-[6vw] py-11 text-center font-body text-[11px] tracking-[0.06em] text-[#a89c8c] sm:flex-row sm:text-left">
      <span className="font-display text-[15px] font-black uppercase tracking-[0.04em] text-parchment">
        {studioName}
      </span>
      <span>{tagline}</span>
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
