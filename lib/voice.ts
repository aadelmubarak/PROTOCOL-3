import { createHash } from "node:crypto";
import type { Db } from "./db";
import { SPEECH, spoken, type Lang } from "./i18n";

// Change the version when the voice changes, so old clips are not reused.
const VERSION = "v2";

/** The call for a token, with the visitor's name. */
export const speech = (db: Db, lang: Lang, label: string, name: string) => say(db, lang, spoken(lang, label, name));

/**
 * Any sentence as MP3, spoken by Sarvam AI. Each is generated once, so saying it again is instant and free. Clips contain a name, so they are deleted after a day.
 * Returns null when the voice is unavailable; the screen then uses the device's own voice.
 */
export async function say(db: Db, lang: Lang, text: string): Promise<Buffer | null> {
  const id = `${VERSION}:${lang}:${createHash("sha256").update(text).digest("hex")}`;
  const [saved] = await db.query<{ audio: string }>("select audio from voice_clips where id = $1", [id]);
  if (saved) return Buffer.from(saved.audio, "base64");

  const key = process.env.SARVAM_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        text, language_code: SPEECH[lang],
        model: "bulbul:v3", speaker: "priya", pace: 0.9, output_audio_codec: "mp3",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const audio = ((await res.json()) as { audios?: string[] }).audios?.join("");
    if (!audio) throw new Error("empty reply");
    await db.query("delete from voice_clips where created_at < now() - interval '1 day'");
    await db.query("insert into voice_clips (id, audio) values ($1, $2) on conflict do nothing", [id, audio]);
    return Buffer.from(audio, "base64");
  } catch (error) {
    console.warn("voice failed:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

/** A visitor's short recording as words, with the language Sarvam AI detected. Null if nothing was understood.
 * "translit" writes the words in English letters, whatever language was spoken. */
export async function listen(recording: ArrayBuffer, type: string, mode: "transcribe" | "translit" = "transcribe"): Promise<{ words: string; lang: Lang | null } | null> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return null;
  try {
    const form = new FormData();
    const plain = type.split(";")[0] || "audio/webm"; // browsers add ";codecs=opus"
    form.append("file", new Blob([recording], { type: plain }), `question.${plain.split("/")[1]}`);
    form.append("model", "saaras:v3");
    form.append("mode", mode);
    form.append("language_code", "unknown");
    const res = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST", headers: { "api-subscription-key": key }, body: form, signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const { transcript, language_code } = (await res.json()) as { transcript?: string; language_code?: string };
    const lang = (Object.keys(SPEECH) as Lang[]).find((l) => SPEECH[l] === language_code) ?? null;
    return transcript?.trim() ? { words: transcript.trim(), lang } : null;
  } catch (error) {
    console.warn("listening failed:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}
