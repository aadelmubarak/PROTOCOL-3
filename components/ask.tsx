"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Problem } from "@/components/ui";
import { ApiError, playAnswer, stopVoice, unlockSound } from "@/lib/client";
import { dict, type Lang } from "@/lib/i18n";

interface Reply { at?: string; heard: string | null; lang?: Lang; text?: string; audio?: string | null; }
const MAX_SECONDS = 8;

/** `now` describes the queue, so an answer disappears once it is out of date.
 * Ask a question aloud and hear the answer, for people who find speaking easier than reading. */
export function AskToken({ secret, lang, now }: { secret: string; lang: Lang; now: string }) {
  const t = dict[lang];
  const [state, setState] = useState<"idle" | "listening" | "thinking">("idle");
  const [reply, setReply] = useState<Reply | null>(null);
  const [problem, setProblem] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  useEffect(() => () => { recorder.current?.stream.getTracks().forEach((track) => track.stop()); stopVoice(); }, []);

  async function send(recording: Blob | null) {
    setState("thinking");
    try {
      const res = await fetch(`/api/tokens/${secret}/ask?lang=${lang}`, { method: "POST", body: recording, headers: recording ? { "Content-Type": recording.type || "audio/webm" } : {} });
      const data = await res.json();
      if (!res.ok) throw new ApiError(data.error, res.status);
      if (data.heard === null) setProblem(t.askFailed);
      else { setReply({ ...data, at: now }); void playAnswer(data.audio, data.lang, data.text); }
    } catch (e) { setProblem(e instanceof ApiError ? e.message : t.askFailed); }
    setState("idle");
  }

  async function listen() {
    if (recorder.current?.state === "recording") return recorder.current.stop();
    unlockSound(); stopVoice(); setProblem(""); setReply(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const parts: Blob[] = [];
      const mic = new MediaRecorder(stream);
      recorder.current = mic;
      mic.ondataavailable = (e) => parts.push(e.data);
      mic.onstop = () => { stream.getTracks().forEach((track) => track.stop()); void send(new Blob(parts, { type: mic.mimeType })); };
      mic.start();
      setState("listening");
      setTimeout(() => { if (mic.state === "recording") mic.stop(); }, MAX_SECONDS * 1000);
    } catch { setProblem(t.micBlocked); }
  }

  return (
    <section className="space-y-3 rounded-3xl bg-ink p-4 text-paper">
      <Button kind="lime" className="w-full text-lg" disabled={state === "thinking"} aria-pressed={state === "listening"} onClick={listen}>
        <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill={state === "listening" ? "currentColor" : "none"} /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        {state === "listening" ? t.listening : state === "thinking" ? t.thinking : t.ask}
      </Button>
      <div aria-live="polite">
        {reply?.at === now ? <div lang={reply.lang} className="space-y-1 px-1">
          {reply.heard && <p className="text-paper/75">“{reply.heard}”</p>}
          <p className="text-xl leading-snug font-semibold">{reply.text}</p>
        </div> : <p className="px-1 leading-snug">{t.askHint}</p>}
      </div>
      <Problem>{problem}</Problem>
      <Button kind="ghost" className="w-full" disabled={state !== "idle"} onClick={() => { unlockSound(); stopVoice(); setProblem(""); void send(null); }}>{t.readAloud}</Button>
      <p className="px-1 text-base leading-snug text-paper/75">{t.askPrivacy}</p>
    </section>
  );
}
