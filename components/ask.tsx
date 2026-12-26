"use client";
import { useState } from "react";
import { Button, MicIcon, Problem } from "@/components/ui";
import { ApiError, playAnswer, postRecording, problemText, stopVoice, unlockSound, useRecorder } from "@/lib/client";
import { dict, type Lang } from "@/lib/i18n";

interface Reply { at?: string; heard: string | null; lang: Lang; text: string; audio: string | null; }

/** `now` describes the queue, so an answer disappears once it is out of date.
 * Ask a question aloud and hear the answer, for people who find speaking easier than reading. */
export function AskToken({ secret, lang, chosen, now }: { secret: string; lang: Lang; chosen: boolean; now: string }) {
  const t = dict[lang];
  const [thinking, setThinking] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [problem, setProblem] = useState("");
  const { listening, toggle } = useRecorder(8, send);

  async function send(recording: Blob | null) {
    setThinking(true);
    try {
      const data = await postRecording<Reply>(`/api/tokens/${secret}/ask?lang=${lang}${chosen ? "&only=1" : ""}`, recording);
      if (data.heard === null) setProblem(t.askFailed);
      else { setReply({ ...data, at: now }); void playAnswer(data.audio, data.lang, data.text); }
    } catch (e) { setProblem(e instanceof ApiError ? problemText(t, e) : t.askFailed); }
    setThinking(false);
  }

  return (
    <section className="space-y-3 rounded-3xl bg-ink p-4 text-paper">
      <Button kind="lime" className="w-full text-lg" disabled={thinking} aria-pressed={listening}
        onClick={() => { setProblem(""); setReply(null); toggle().catch(() => setProblem(t.micBlocked)); }}>
        <MicIcon on={listening} />
        {listening ? t.listening : thinking ? t.thinking : t.ask}
      </Button>
      <div aria-live="polite">
        {reply?.at === now ? <div lang={reply.lang} className="space-y-1 px-1">
          {reply.heard && <p className="text-paper/75">“{reply.heard}”</p>}
          <p className="text-xl leading-snug font-semibold">{reply.text}</p>
        </div> : <p className="px-1 leading-snug">{t.askHint}</p>}
      </div>
      <Problem>{problem}</Problem>
      <Button kind="ghost" className="w-full" disabled={listening || thinking} onClick={() => { unlockSound(); stopVoice(); setProblem(""); void send(null); }}>{t.readAloud}</Button>
      <p className="px-1 text-base leading-snug text-paper/75">{t.askPrivacy}</p>
    </section>
  );
}
