"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { LANGS, type Dict, type Lang } from "@/lib/i18n";
import { Rise } from "./motion";

const STYLES = {
  primary: "bg-ink text-paper hover:bg-teal",
  lime: "bg-lime text-ink hover:bg-[#d8fb55]",
  plain: "bg-card text-ink ring-1 ring-line ring-inset hover:bg-white hover:ring-field",
  ghost: "bg-white/12 text-white ring-1 ring-white/25 ring-inset hover:bg-white/22",
  danger: "text-red-800 hover:bg-red-50",
};
export const pill = (kind: keyof typeof STYLES = "primary") =>
  `inline-flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-full px-5 py-2 font-semibold transition duration-200 active:scale-[.96] disabled:cursor-not-allowed disabled:opacity-45 ${STYLES[kind]}`;

export function Button({ kind = "primary", className = "", ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof STYLES }) {
  return <button type="button" {...props} className={`${pill(kind)} ${className}`} />;
}

/** Round arrow at the end of a main action. */
export const Arrow = ({ dark }: { dark?: boolean }) => (
  <span aria-hidden className={`-mr-3 grid size-8 shrink-0 place-items-center rounded-full ${dark ? "bg-ink text-lime" : "bg-lime text-ink"}`}>
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
  </span>
);

export function Logo({ light }: { light?: boolean }) {
  return (
    <span className={`flex items-center gap-2 text-xl font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>
      <svg viewBox="0 0 32 22" className="h-5" aria-hidden><path d="M3 0h26a3 3 0 0 1 3 3v4a4 4 0 0 0 0 8v4a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3v-4a4 4 0 0 0 0-8V3a3 3 0 0 1 3-3z" fill={light ? "#c8f135" : "#14201a"} /><path d="M10 11l4 4 8-8" fill="none" stroke={light ? "#14201a" : "#c8f135"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      TokenTap
    </span>
  );
}

export function Field({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      <input {...props} className="min-h-13 w-full rounded-2xl border border-field bg-white px-4 text-lg transition duration-200 focus:border-ink focus:ring-4 focus:ring-lime/60 focus:outline-none" />
      {hint && <span className="mt-1.5 block text-base leading-snug text-muted">{hint}</span>}
    </label>
  );
}

export function MicIcon({ on }: { on: boolean }) {
  return <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill={on ? "currentColor" : "none"} /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-card p-5 ${className}`}>{children}</section>;
}

export function Problem({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-red-900">{children}</p> : null;
}

export function LangPicker({ lang, onChange, label }: { lang: Lang; onChange: (l: Lang) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex w-full justify-between rounded-full bg-teal/85 p-1 ring-1 ring-white/20 backdrop-blur-md">
      {(Object.keys(LANGS) as Lang[]).map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => onChange(l)}
          className={`min-h-11 grow cursor-pointer rounded-full px-1.5 text-[0.9rem] sm:text-base font-semibold transition duration-200 ${l === lang ? "bg-lime text-ink" : "text-white hover:bg-white/15"}`}>
          {LANGS[l]}
        </button>
      ))}
    </div>
  );
}

/** Why the counter has stopped, and for about how long. */
export function PauseNote({ pause, t }: { pause: { minutes: number; reason: "break" | "emergency" | "technical" }; t: Dict }) {
  return <p role="status" className="rounded-2xl bg-clay px-4 py-3 leading-snug text-ink"><b className="block text-lg">{t.paused.replace("{n}", String(pause.minutes))}</b>{t[pause.reason]}</p>;
}

/** Whether the visitor is likely to be seen before the counter closes. */
export function TodayNote({ today, closes, t }: { today: "likely" | "unsure" | "unlikely" | null; closes: string | null; t: Dict }) {
  if (!today || !closes) return null;
  const text = { likely: t.todayLikely, unsure: t.todayUnsure, unlikely: t.todayUnlikely }[today];
  return <p role="status" className={`rounded-2xl px-4 py-3 leading-snug font-semibold ${today === "likely" ? "bg-lime-soft" : "bg-clay text-ink"}`}>{text.replace("{t}", closes)}</p>;
}

/** A paper panel over the out-of-focus landscape. */
export function Shell({ children, right, wide }: { children: ReactNode; right?: ReactNode; wide?: boolean }) {
  return (
    <div className="meadow flex flex-1 flex-col px-3 pb-3 sm:px-6 sm:pb-6">
      <header className={`mx-auto flex min-h-18 w-full flex-wrap items-center justify-between gap-2 px-2 py-3 ${wide ? "max-w-6xl" : "max-w-lg"}`}>
        <Logo light />{right}
      </header>
      <Rise className={`mx-auto flex w-full flex-1 flex-col ${wide ? "max-w-6xl" : "max-w-lg"}`}>
        <main className="flex flex-1 flex-col gap-4 rounded-[2rem] bg-paper p-4 sm:p-6">{children}</main>
      </Rise>
    </div>
  );
}
