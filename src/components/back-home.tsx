"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mb-5 inline-flex items-center gap-2 text-[15px] text-neutral-600 transition hover:text-neutral-950">
      <ArrowLeftIcon className="h-[18px] w-[18px]" /> {children}
    </Link>
  );
}
