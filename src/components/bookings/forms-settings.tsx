"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { updateFormsSettings } from "@/app/dashboard/bookings/actions";
import type { QuestionnaireQuestion } from "@/types/database";

const MAX = 15;

type Draft = QuestionnaireQuestion & { key: string };

/**
 * Formulario de contacto y cuestionario después de reservar: activarlos y
 * editar las preguntas (orden, respuesta larga, obligatoria).
 */
export function FormsSettingsCard({
  initial,
}: {
  initial: {
    contactForm: boolean;
    questionnaire: boolean;
    /** Preguntas en uso (las propias o las predeterminadas en el idioma del panel). */
    questions: QuestionnaireQuestion[];
    isDefault: boolean;
    defaults: QuestionnaireQuestion[];
  };
}) {
  const f = useI18n().t.bookings.forms;
  const [state, action] = useActionState(updateFormsSettings, null);
  const [questionnaire, setQuestionnaire] = useState(initial.questionnaire);
  const [touched, setTouched] = useState(!initial.isDefault);
  const [items, setItems] = useState<Draft[]>(() => initial.questions.map((q) => ({ ...q, key: q.id })));

  const edit = (key: string, patch: Partial<QuestionnaireQuestion>) => {
    setTouched(true);
    setItems((prev) => prev.map((q) => (q.key === key ? { ...q, ...patch } : q)));
  };
  const move = (i: number, dir: -1 | 1) => {
    setTouched(true);
    setItems((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };
  const payload = touched ? JSON.stringify(items.map(({ id, label, long, required }) => ({ id, label, long, required }))) : "default";

  return (
    <form action={action} className="card space-y-5 p-5">
      <div>
        <h2 className="font-semibold">{f.settingsTitle}</h2>
        <p className="mt-1 text-sm text-neutral-500">{f.settingsHelp}</p>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="contactForm" defaultChecked={initial.contactForm} className="mt-0.5" />
        <span className="font-medium">{f.contactToggle}</span>
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="questionnaire"
          checked={questionnaire}
          onChange={(e) => setQuestionnaire(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          <span className="font-medium">{f.questionnaireToggle}</span>
          <span className="block text-xs text-neutral-500">{f.questionnaireHelp}</span>
        </span>
      </label>

      <input type="hidden" name="questions" value={payload} />
      {questionnaire ? (
        <fieldset className="space-y-3 rounded-2xl bg-neutral-50 p-4">
          <legend className="sr-only">{f.questions}</legend>
          <p className="text-sm font-semibold">{f.questions}</p>
          {!touched ? <p className="text-xs text-neutral-500">{f.defaultsNote}</p> : null}
          <ol className="space-y-3">
            {items.map((q, i) => (
              <li key={q.key} className="rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex items-start gap-2">
                  <span className="mt-2.5 w-5 shrink-0 text-right text-xs text-neutral-400">{i + 1}.</span>
                  <textarea
                    className="input min-h-[44px] flex-1 resize-y py-2 text-sm"
                    rows={1}
                    maxLength={200}
                    value={q.label}
                    placeholder={f.questionPlaceholder}
                    onChange={(e) => edit(q.key, { label: e.target.value })}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 pl-7 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={q.long} onChange={(e) => edit(q.key, { long: e.target.checked })} />
                    {f.long}
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={q.required} onChange={(e) => edit(q.key, { required: e.target.checked })} />
                    {f.required}
                  </label>
                  <span className="ml-auto flex gap-3">
                    <button type="button" className="text-neutral-500 hover:text-neutral-900 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={f.up}>
                      ↑
                    </button>
                    <button
                      type="button"
                      className="text-neutral-500 hover:text-neutral-900 disabled:opacity-30"
                      disabled={i === items.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={f.down}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="text-red-600 hover:underline"
                      onClick={() => {
                        setTouched(true);
                        setItems((prev) => prev.filter((x) => x.key !== q.key));
                      }}
                    >
                      {f.remove}
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              className="btn-secondary py-1.5 text-sm"
              disabled={items.length >= MAX}
              onClick={() => {
                setTouched(true);
                setItems((prev) => [...prev, { key: crypto.randomUUID(), id: "", label: "", long: false, required: false }]);
              }}
            >
              {f.add}
            </button>
            {items.length >= MAX ? <span className="text-xs text-neutral-500">{f.max(MAX)}</span> : null}
            {touched ? (
              <button
                type="button"
                className="text-xs text-neutral-500 underline"
                onClick={() => {
                  setTouched(false);
                  setItems(initial.defaults.map((q) => ({ ...q, key: `${q.id}-${Date.now()}` })));
                }}
              >
                {f.reset}
              </button>
            ) : null}
          </div>
        </fieldset>
      ) : null}

      <FormMessage state={state} />
      <SubmitButton className="btn-primary" pendingLabel="…">
        {f.save}
      </SubmitButton>
    </form>
  );
}
