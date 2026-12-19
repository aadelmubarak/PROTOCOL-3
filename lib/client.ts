"use client";
import { useCallback, useRef, useEffect, useState, useSyncExternalStore } from "react";
import { dict, LANGS, SPEECH, spoken, type Lang } from "./i18n";

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function api<T = unknown>(url: string, body?: object): Promise<T> {
  const res = await fetch(url, body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status);
  return data as T;
}

/** A value kept in this browser, shared by every component that uses the same key. */
export function useStored(key: string): [string | null, (value: string | null) => void] {
  const value = useSyncExternalStore(
    (notify) => {
      window.addEventListener("storage", notify);
      return () => window.removeEventListener("storage", notify);
    },
    () => localStorage.getItem(key),
    () => null,
  );
  const set = useCallback((next: string | null) => {
    if (next === null) localStorage.removeItem(key);
    else localStorage.setItem(key, next);
    window.dispatchEvent(new Event("storage"));
  }, [key]);
  return [value, set];
}

export function useLang() {
  const [stored, setLang] = useStored("tokentap:lang");
  const lang: Lang = stored && stored in LANGS ? (stored as Lang) : "en";
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return { lang, setLang, t: dict[lang] };
}

/**
 * Live updates: asks the server every few seconds, at once when the phone wakes up or
 * comes back online, and keeps showing the last known state while disconnected.
 */
export function useLive<T>(url: string, everyMs = 3000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [offline, setOffline] = useState(false);
  const asked = useRef(0);
  const shown = useRef(0);

  const refresh = useCallback(async () => {
    const turn = ++asked.current;
    try {
      const next = await api<T>(url);
      if (turn < shown.current) return; // a slow, older answer must not replace a newer one
      shown.current = turn;
      setData(next); setError(null); setOffline(false);
    } catch (e) {
      if (turn < shown.current) return;
      if (e instanceof ApiError && e.status < 500) { setError(e); setOffline(false); }
      else setOffline(true);
    }
  }, [url]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const loop = async () => {
      await refresh();
      if (!stopped) timer = setTimeout(loop, everyMs);
    };
    const wake = () => { if (document.visibilityState === "visible") void refresh(); };
    void loop();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      stopped = true; clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [refresh, everyMs]);

  return { data, error, offline, refresh };
}

let audio: AudioContext | null = null;
let playing: AudioBufferSourceNode | null = null;
/** Browsers only allow sound after a tap, so call this from a button. */
export function unlockSound() {
  audio ??= new AudioContext();
  void audio.resume();
}
export function chime() {
  if (!audio) return;
  for (const [i, hz] of [660, 880].entries()) {
    const at = audio.currentTime + i * 0.25;
    const osc = audio.createOscillator(); const gain = audio.createGain();
    osc.frequency.value = hz; osc.connect(gain).connect(audio.destination);
    gain.gain.setValueAtTime(0.3, at); gain.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
    osc.start(at); osc.stop(at + 0.5);
  }
}

const voiceUrl = (slug: string, lang: Lang, label: string) => `/api/counters/${slug}/voice?lang=${lang}&token=${label}`;
const ALL = Object.keys(LANGS) as Lang[];

/** Fetches the next token's audio early, so it plays at once when staff call it. */
export function prepareVoice(slug: string, label: string) {
  for (const lang of ALL) void fetch(voiceUrl(slug, lang, label)).catch(() => {});
}

function deviceVoice(lang: Lang, text: string) {
  if (!("speechSynthesis" in window)) return;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").startsWith(lang));
  if (!voice && lang !== "en") return;
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = SPEECH[lang]; speech.rate = 0.85;
  if (voice) speech.voice = voice;
  return new Promise<void>((done) => { speech.onend = speech.onerror = () => done(); speechSynthesis.speak(speech); });
}

let latest = 0;
/** Chimes, then says the token in every language. A newer call replaces one still being spoken. */
export async function announce(slug: string, label: string) {
  const turn = ++latest;
  stopVoice();
  chime();
  const context = audio;
  if (!context) return;
  const clips = ALL.map(async (lang) => {
    const res = await fetch(voiceUrl(slug, lang, label));
    return res.status === 200 ? context.decodeAudioData(await res.arrayBuffer()) : null;
  }).map((clip) => clip.catch(() => null));
  await new Promise((done) => setTimeout(done, 900));
  for (const [i, lang] of ALL.entries()) {
    const clip = await clips[i];
    if (turn !== latest) return;
    if (!clip) { await deviceVoice(lang, spoken(lang, label)); continue; }
    const source = context.createBufferSource();
    source.buffer = clip; source.connect(context.destination);
    playing = source;
    await new Promise<void>((done) => { source.onended = () => done(); source.start(); });
  }
}

/** Plays a spoken answer, or reads it with the device's own voice when there is no recording. */
export async function playAnswer(base64: string | null, lang: Lang, text: string) {
  const turn = ++latest;
  stopVoice();
  const clip = base64 && audio
    ? await audio.decodeAudioData(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer).catch(() => null) : null;
  if (turn !== latest) return;
  if (!clip || !audio) return void deviceVoice(lang, text);
  playing = audio.createBufferSource();
  playing.buffer = clip; playing.connect(audio.destination); playing.start();
}

export function stopVoice() {
  playing?.stop(); playing = null;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/** Records a few seconds from the microphone. `toggle` starts or finishes, and fails if the microphone is off. */
export function useRecorder(maxSeconds: number, onDone: (recording: Blob) => void) {
  const [listening, setListening] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  useEffect(() => () => { recorder.current?.stream.getTracks().forEach((track) => track.stop()); stopVoice(); }, []);

  async function toggle() {
    if (recorder.current?.state === "recording") return recorder.current.stop();
    unlockSound(); stopVoice();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const parts: Blob[] = [];
    const mic = new MediaRecorder(stream);
    recorder.current = mic;
    mic.ondataavailable = (e) => parts.push(e.data);
    mic.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setListening(false);
      onDone(new Blob(parts, { type: mic.mimeType }));
    };
    mic.start();
    setListening(true);
    setTimeout(() => { if (mic.state === "recording") mic.stop(); }, maxSeconds * 1000);
  }
  return { listening, toggle };
}

/** Sends a recording, or nothing, and returns the server's answer. */
export async function postRecording<T>(url: string, recording: Blob | null): Promise<T> {
  const res = await fetch(url, { method: "POST", body: recording, headers: recording ? { "Content-Type": recording.type || "audio/webm" } : {} });
  const data = await res.json();
  if (!res.ok) throw new ApiError(data.error, res.status);
  return data;
}
