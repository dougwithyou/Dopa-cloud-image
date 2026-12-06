import type { ContactKind, ContactLink } from '@/lib/landing/studio-home';
import { cn } from '@/lib/cn';

const ICONS: Record<ContactKind, React.ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" />
      <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9a5 5 0 0 1-2.3-2.3l.9-1-1-2z" />
    </>
  ),
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
    </>
  ),
  website: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
    </>
  ),
};

/** Botones de redes y contacto del estudio (página principal). */
export function ContactLinks({ links, tone = 'light', className }: { links: ContactLink[]; tone?: 'light' | 'dark'; className?: string }) {
  if (!links.length) return null;
  return (
    <ul className={cn('flex flex-wrap gap-2', className)}>
      {links.map((link) => (
        <li key={link.kind}>
          <a
            href={link.href}
            target={link.kind === 'email' ? undefined : '_blank'}
            rel="noopener noreferrer"
            className={cn(
              'inline-flex max-w-full items-center gap-2 rounded-full border px-3.5 py-2 font-body text-[13px] transition-colors',
              tone === 'dark'
                ? 'border-white/40 bg-black/20 text-[#f8f1e4] backdrop-blur-sm hover:bg-black/35'
                : 'border-ink/15 bg-white/60 text-ink hover:border-ink/40',
            )}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {ICONS[link.kind]}
            </svg>
            <span className="truncate">{link.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
