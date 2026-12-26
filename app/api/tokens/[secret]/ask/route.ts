import { answer, understand } from "@/lib/assistant";
import { db } from "@/lib/db";
import { handle, lang as langInput, readRecording } from "@/lib/http";
import { spendAsk, visitorView } from "@/lib/queue";
import { listen, say } from "@/lib/voice";

/**
 * "Ask about my token": a short recording in, a spoken answer out. "only" means the visitor
 * picked a language, so the answer stays in it; otherwise it follows the language that was spoken.
 * With no recording it simply reads the visitor's status aloud. Recordings are never stored.
 */
export const POST = (req: Request, ctx: { params: Promise<{ secret: string }> }) => handle(async () => {
  const { secret } = await ctx.params;
  const chosen = langInput.parse(new URL(req.url).searchParams.get("lang"));
  const recording = await readRecording(req);
  const database = await db();
  await spendAsk(database, secret); // also proves the private link is real, before any paid call
  const heard = recording.byteLength ? await listen(recording, req.headers.get("content-type") ?? "") : null;
  if (recording.byteLength && !heard) return { heard: null };
  const lang = new URL(req.url).searchParams.has("only") ? chosen : heard?.lang ?? chosen;
  const intent = heard ? understand(heard.words) : "status";
  const view = await visitorView(database, secret);
  if (!view) throw new Error("NOT_FOUND");
  const text = answer(lang, view, intent);
  return { heard: heard?.words ?? "", lang, intent, text, audio: (await say(database, lang, text))?.toString("base64") ?? null };
});
