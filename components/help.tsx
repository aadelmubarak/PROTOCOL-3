"use client";
import { useState } from "react";
import { Button, pill, Problem } from "@/components/ui";
import { api, problemText, unlockSound } from "@/lib/client";
import type { Dict } from "@/lib/i18n";

const SLOW = 45; // seconds without an answer before the page says so

/**
 * Calls the staff to someone who feels worse or needs help. It gives no advice about health and promises
 * nothing: it says whether a person has answered, and always shows the emergency number.
 */
export function HelpCall({ secret, help, t, onChange }: {
  secret: string; help: { seconds: number; seenBy: string | null } | null; t: Dict; onChange: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);

  async function send(needed: boolean) {
    if (needed && !window.confirm(t.helpConfirm)) return;
    unlockSound(); setBusy(true); setProblem(null);
    await api(`/api/tokens/${secret}`, { action: "help", needed }).catch(setProblem);
    await onChange();
    setBusy(false);
  }

  const call = <a href="tel:112" className={`${pill("plain")} w-full`}>{t.call112}</a>;
  if (!help) return <div className="space-y-2">
    <Button className="w-full !bg-red-800 text-lg !text-white hover:!bg-red-900" disabled={busy} onClick={() => send(true)}>{t.help}</Button>
    <Problem>{problemText(t, problem)}</Problem>
    {problem !== null && call}
  </div>;
  return (
    <section className="space-y-3 rounded-3xl bg-red-800 p-4 text-white">
      <p role="alert" className="text-xl leading-snug font-semibold">{help.seenBy ? t.helpSeen.replace("{n}", help.seenBy) : help.seconds >= SLOW ? t.helpSlow : t.helpSent}</p>
      {call}
      <Button kind="ghost" className="w-full" disabled={busy} onClick={() => send(false)}>{t.helpEnd}</Button>
      <Problem>{problemText(t, problem)}</Problem>
    </section>
  );
}
