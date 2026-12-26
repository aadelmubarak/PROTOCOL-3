"use client";
import { useState } from "react";
import { Button } from "@/components/ui";
import { useStored } from "@/lib/client";
import type { Dict } from "@/lib/i18n";

const MAX = 5;
const READY = ["q1", "q2", "q3"] as const;
/** Ready-made questions are saved by key, so they follow the page's language. */
export const questionText = (t: Dict, q: string) => READY.some((k) => k === q) ? t[q as (typeof READY)[number]] : q;

/** Questions to ask at the counter. They stay on this phone and are never sent, because they may be about health. */
export function useQuestions(secret: string) {
  const [saved, setSaved] = useStored(`tokentap:questions:${secret}`);
  const questions: string[] = saved ? JSON.parse(saved) : [];
  return { questions, save: (list: string[]) => setSaved(list.length ? JSON.stringify(list) : null) };
}

export function MyQuestions({ secret, t }: { secret: string; t: Dict }) {
  const { questions, save } = useQuestions(secret);
  const [text, setText] = useState("");
  const add = (q: string) => { if (q.trim() && !questions.includes(q.trim())) save([...questions, q.trim()]); };
  const full = questions.length >= MAX;

  return (
    <details className="group rounded-3xl bg-paper px-4 py-1">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 text-lg font-semibold">{t.qTitle}{questions.length > 0 && ` (${questions.length})`}<span aria-hidden className="text-2xl transition group-open:rotate-45">+</span></summary>
      <div className="space-y-3 pb-4">
        <p className="leading-snug text-muted">{t.qHint}</p>
        {[...READY, ...questions.filter((q) => !READY.some((k) => k === q))].map((q) => {
          const on = questions.includes(q);
          return <Button key={q} kind={on ? "primary" : "plain"} aria-pressed={on} disabled={!on && full} className="w-full !justify-start text-left leading-snug"
            onClick={() => (on ? save(questions.filter((x) => x !== q)) : add(q))}><span aria-hidden>{on ? "✓" : "+"}</span>{questionText(t, q)}</Button>;
        })}
        {!full && <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(text); setText(""); }}>
          <input aria-label={t.qOwn} placeholder={t.qOwn} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} className="min-h-12 min-w-0 grow rounded-2xl border border-field bg-white px-4 focus:border-ink focus:outline-none" />
          <Button type="submit" disabled={!text.trim()}>{t.qAdd}</Button>
        </form>}
      </div>
    </details>
  );
}
