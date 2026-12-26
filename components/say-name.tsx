"use client";
import { useState } from "react";
import { Button, MicIcon, Problem } from "@/components/ui";
import { ApiError, playAnswer, postRecording, problemText, useRecorder } from "@/lib/client";
import { dict, type Lang } from "@/lib/i18n";

interface Heard { name: string | null; lang: Lang; text: string; audio: string | null; }

/** Fills in the name from speech, for people who cannot type. They can still correct it by hand. */
export function SayName({ slug, lang, onName }: { slug: string; lang: Lang; onName: (name: string) => void }) {
  const t = dict[lang];
  const [thinking, setThinking] = useState(false);
  const [heard, setHeard] = useState("");
  const [problem, setProblem] = useState("");
  const { listening, toggle } = useRecorder(6, async (recording) => {
    setThinking(true);
    try {
      const data = await postRecording<Heard>(`/api/counters/${slug}/name?lang=${lang}`, recording);
      if (!data.name) setProblem(t.askFailed);
      else { onName(data.name); setHeard(data.text); void playAnswer(data.audio, data.lang, data.text); }
    } catch (e) { setProblem(e instanceof ApiError ? problemText(t, e) : t.askFailed); }
    setThinking(false);
  });

  return (
    <div className="space-y-2">
      <Button kind="plain" className="w-full text-lg" disabled={thinking} aria-pressed={listening}
        onClick={() => { setProblem(""); setHeard(""); toggle().catch(() => setProblem(t.nameMicOff)); }}>
        <MicIcon on={listening} />{listening ? t.listening : thinking ? t.loading : t.sayName}
      </Button>
      <p aria-live="polite" className={heard ? "rounded-2xl bg-lime-soft px-4 py-3 font-semibold" : "text-base leading-snug text-muted"}>{heard || t.askPrivacy}</p>
      <Problem>{problem}</Problem>
    </div>
  );
}
