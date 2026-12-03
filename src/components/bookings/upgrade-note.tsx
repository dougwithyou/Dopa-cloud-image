import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";

/** Aviso de un límite del plan, con enlace a Facturación para cambiar de plan. */
export function UpgradeNote({ text, cta, className = "" }: { text: string; cta: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 rounded-2xl bg-dash-yellow-soft p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <p className="text-neutral-800">{text}</p>
      <Link href="/dashboard/billing" className="btn-primary shrink-0 self-start text-sm sm:self-auto">
        {cta} <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </div>
  );
}
