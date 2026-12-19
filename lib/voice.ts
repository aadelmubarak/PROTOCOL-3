import { createHash } from "node:crypto";
import type { Db } from "./db";
import { SPEECH, spoken, type Lang } from "./i18n";

// Change the version when the voice changes, so old clips are not reused.
const VERSION = "v2";

/**
 * The announcement as MP3, spoken by Sarvam AI. Each sentence is generated once, so calling someone
 * again is instant and free. Clips contain a name, so they are deleted after a day.
 * Returns null when the voice is unavailable; the screen then uses the device's own voice.
 */
export async function speech(db: Db, lang: Lang, label: string, name: string): Promise<Buffer | null> {
  const text = spoken(lang, label, name);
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
