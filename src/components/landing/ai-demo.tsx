"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, SignatureIcon, SparklesIcon } from "@/components/icons";
import { Shot } from "@/components/landing/visuals";
import { SignatureScribble } from "@/components/landing/home-visuals";

/*
 * Demos de la sección "IA" de la portada: una caja de prompt que se escribe
 * sola, el botón "Generar" y el resultado que aparece por partes (una página
 * de reserva o un contrato). Arrancan al verse en pantalla, se pausan fuera
 * de ella y se repiten. Con "reducir movimiento" se ven completas y quietas.
 */

type DemoState = { typed: number; generating: boolean; shown: number };

/** Máquina de pasos: escribir → generar → mostrar `steps` partes → esperar → repetir. */
function useDemo(chars: number, steps: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<DemoState>({
    typed: 0,
    generating: false,
    shown: 0,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let timer = 0;
    let next: (() => void) | null = null;
    let visible = false;
    let typed = 0;
    let shown = 0;

    const later = (fn: () => void, ms: number) => {
      next = fn;
      if (visible) timer = window.setTimeout(() => ((next = null), fn()), ms);
    };
    const type = () => {
      typed = Math.min(typed + 2, chars);
      setState({ typed, generating: false, shown: 0 });
      if (typed < chars) later(type, 45);
      else later(generate, 450);
    };
    const generate = () => {
      setState({ typed, generating: true, shown: 0 });
      later(reveal, 1100);
    };
    const reveal = () => {
      shown += 1;
      setState({ typed, generating: false, shown });
      if (shown < steps) later(reveal, 420);
      else later(reset, 5200);
    };
    const reset = () => {
      typed = 0;
      shown = 0;
      setState({ typed: 0, generating: false, shown: 0 });
      later(type, 800);
    };

    if (reduce) {
      timer = window.setTimeout(
        () => setState({ typed: chars, generating: false, shown: steps }),
        0,
      );
      return () => window.clearTimeout(timer);
    }

    next = type;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        window.clearTimeout(timer);
        if (visible && next) later(next, 500);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [chars, steps]);

  return { ref, ...state };
}

/** Líneas grises de "cargando" que se ven mientras aún no hay resultado. */
function Skeleton({
  on,
  children,
  className = "",
}: {
  on: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`pointer-events-none absolute transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}

function Bars({ widths }: { widths: string[] }) {
  return (
    <div className="space-y-2.5">
      {widths.map((w, i) => (
        <span
          key={i}
          className="block h-2.5 rounded-full bg-neutral-100"
          style={{ width: w }}
        />
      ))}
    </div>
  );
}

/** Aparece cuando la demo llega a su paso. */
function step(on: boolean) {
  return `transition duration-500 ease-out ${on ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`;
}

/** Caja del prompt: etiqueta, texto que se escribe y botón "Generar". */
function PromptBox({
  label,
  prompt,
  typed,
  generating,
  done,
  generate,
  generatingLabel,
}: {
  label: string;
  prompt: string;
  typed: number;
  generating: boolean;
  done: boolean;
  generate: string;
  generatingLabel: string;
}) {
  const typing = typed < prompt.length;
  return (
    <div className="rounded-[22px] bg-white p-3.5 text-neutral-950 shadow-[0_24px_50px_-28px_rgb(0_0_0/0.6)]">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] text-neutral-500 uppercase">
        <SparklesIcon className="h-3.5 w-3.5 text-dash-blue" /> {label}
      </p>
      {/* El texto completo reserva la altura; encima se ve lo ya escrito. */}
      <p className="relative mt-2 text-[13px] leading-snug sm:text-sm">
        <span className="invisible">{prompt}</span>
        <span className="absolute inset-0">
          {prompt.slice(0, typed)}
          {typing || typed === 0 ? <span className="ai-caret" /> : null}
        </span>
      </p>
      <div className="mt-3 flex justify-end">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            generating
              ? "ai-shimmer text-neutral-950"
              : done
                ? "bg-dash-bg text-neutral-500"
                : "bg-neutral-950 text-white"
          } ${!typing && !generating && !done ? "scale-95" : ""}`}
        >
          <SparklesIcon className="h-3.5 w-3.5" />{" "}
          {generating ? generatingLabel : generate}
        </span>
      </div>
    </div>
  );
}

export type LandingDemoText = {
  promptLabel: string;
  landingPrompt: string;
  generate: string;
  generating: string;
  eyebrow: string;
  pageTitle: string;
  pageText: string;
  includes: readonly string[];
  price: string;
  book: string;
  langs: string;
};

/** Prompt → página de reserva armándose por partes. */
export function PromptBuildDemo({
  text,
  className = "",
}: {
  text: LandingDemoText;
  className?: string;
}) {
  const STEPS = 5;
  const { ref, typed, generating, shown } = useDemo(
    text.landingPrompt.length,
    STEPS,
  );
  return (
    <div
      ref={ref}
      className={`relative rounded-[30px] bg-white/[0.06] p-3 ring-1 ring-white/10 sm:p-4 ${className}`}
      aria-hidden
    >
      <PromptBox
        label={text.promptLabel}
        prompt={text.landingPrompt}
        typed={typed}
        generating={generating}
        done={shown > 0}
        generate={text.generate}
        generatingLabel={text.generating}
      />
      <div
        className={`relative mt-3 overflow-hidden rounded-[22px] bg-white text-neutral-950 transition ${generating ? "ai-pulse" : ""}`}
      >
        <Skeleton on={shown === 0} className="inset-0">
          <div className="aspect-[16/8] bg-neutral-100" />
          <div className="space-y-5 p-4">
            <Bars widths={["92%", "78%"]} />
            <Bars widths={["55%", "48%", "60%"]} />
            <span className="block h-11 rounded-2xl bg-neutral-100" />
          </div>
        </Skeleton>
        <div className={`relative ${step(shown >= 1)}`}>
          <Shot p="family-tree-800x400" className="aspect-[16/8]" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pt-8 pb-3 text-white">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-white/80 uppercase">
              {text.eyebrow}
            </p>
            <p className="text-xl leading-tight font-semibold tracking-tight">
              {text.pageTitle}
            </p>
          </div>
        </div>
        <div className="space-y-3 p-4">
          <p
            className={`text-[13px] leading-snug text-neutral-600 ${step(shown >= 2)}`}
          >
            {text.pageText}
          </p>
          <ul className={`grid gap-1.5 text-[12px] ${step(shown >= 3)}`}>
            {text.includes.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-dash-yellow">
                  <CheckIcon className="h-2.5 w-2.5" />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div
            className={`flex items-center justify-between gap-2 rounded-2xl bg-dash-bg p-1.5 pl-3 ${step(shown >= 4)}`}
          >
            <span className="text-lg font-semibold tracking-tight">
              {text.price}
            </span>
            <span className="rounded-full bg-neutral-950 px-4 py-2 text-[11px] font-semibold text-white">
              {text.book}
            </span>
          </div>
        </div>
      </div>
      <span
        className={`absolute -right-2 bottom-24 rounded-full bg-dash-blue px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-neutral-950 shadow-lg sm:-right-4 ${step(
          shown >= 5,
        )}`}
      >
        {text.langs}
      </span>
    </div>
  );
}

export type ContractDemoText = {
  promptLabel: string;
  contractPrompt: string;
  generate: string;
  generating: string;
  contractTitle: string;
  clauses: readonly { title: string; text: string }[];
  signed: string;
};

/** Resalta los datos que faltan, que la IA deja entre [corchetes]. */
function withBlanks(text: string) {
  return text.split(/(\[[^\]]+\])/).map((part, i) =>
    part.startsWith("[") ? (
      <mark
        key={i}
        className="rounded bg-dash-yellow-soft px-1 text-neutral-950"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/** Prompt → contrato escrito por cláusulas, y al final la firma. */
export function ContractDraftDemo({
  text,
  className = "",
}: {
  text: ContractDemoText;
  className?: string;
}) {
  const steps = text.clauses.length + 1;
  const { ref, typed, generating, shown } = useDemo(
    text.contractPrompt.length,
    steps,
  );
  const signed = shown >= steps;
  return (
    <div
      ref={ref}
      className={`relative rounded-[30px] bg-white/[0.06] p-3 ring-1 ring-white/10 sm:p-4 ${className}`}
      aria-hidden
    >
      <PromptBox
        label={text.promptLabel}
        prompt={text.contractPrompt}
        typed={typed}
        generating={generating}
        done={shown > 0}
        generate={text.generate}
        generatingLabel={text.generating}
      />
      <div
        className={`mt-3 rounded-[22px] bg-white p-4 text-neutral-950 transition ${generating ? "ai-pulse" : ""}`}
      >
        <p className="text-sm font-semibold">{text.contractTitle}</p>
        <div className="relative">
          <Skeleton on={shown === 0} className="inset-x-0 top-1">
            <div className="space-y-5">
              {text.clauses.map((clause) => (
                <Bars key={clause.title} widths={["30%", "85%"]} />
              ))}
            </div>
          </Skeleton>
          <ol className="mt-3 space-y-2.5">
            {text.clauses.map((clause, i) => (
              <li key={clause.title} className={step(shown >= i + 1)}>
                <p className="text-[12px] font-semibold">{clause.title}</p>
                <p className="text-[12px] leading-snug text-neutral-600">
                  {withBlanks(clause.text)}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3 border-t border-black/10 pt-2">
          <span
            className="block overflow-hidden transition-[width] duration-[1200ms] ease-out"
            style={{ width: signed ? "9rem" : "0rem" }}
          >
            <SignatureScribble className="h-8 w-36 text-dash-blue" />
          </span>
          <span
            className={`flex items-center gap-1.5 rounded-full bg-neutral-950 py-1 pr-3 pl-1 text-[11px] font-semibold text-white ${step(signed)}`}
            style={{ transitionDelay: signed ? "0.9s" : "0s" }}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-dash-blue">
              <SignatureIcon className="h-3 w-3" />
            </span>
            {text.signed}
          </span>
        </div>
      </div>
    </div>
  );
}
