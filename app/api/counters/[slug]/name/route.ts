import { spokenName } from "@/lib/assistant";
import { counterFrom, type SlugContext } from "@/lib/guard";
import { handle, lang as langInput, readRecording } from "@/lib/http";
import { spendNameAsk } from "@/lib/queue";
import { dict } from "@/lib/i18n";
import { listen, say } from "@/lib/voice";

/**
 * "Say my name": for visitors who cannot type. Returns the name in English letters, so staff can read
 * it, and says it back so the visitor can check it by ear. Nothing joins the queue until they confirm.
 */
export const POST = (req: Request, ctx: SlugContext) => handle(async () => {
  const lang = langInput.parse(new URL(req.url).searchParams.get("lang"));
  const recording = await readRecording(req);
  const { database, counter } = await counterFrom(ctx);
  if (!counter.joining_open) throw new Error("JOIN_CLOSED");
  await spendNameAsk(database, counter.id);
  const heard = recording.byteLength ? await listen(recording, req.headers.get("content-type") ?? "", "translit") : null;
  const name = heard ? spokenName(heard.words) : "";
  if (!name) return { name: null };
  const text = dict[lang].heardName.replace("{n}", name);
  return { name, lang, text, audio: (await say(database, lang, text))?.toString("base64") ?? null };
});
