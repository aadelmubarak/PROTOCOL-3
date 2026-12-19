import { counterFrom, type SlugContext } from "@/lib/guard";
import { handle, lang } from "@/lib/http";
import { nameToCall } from "@/lib/queue";
import { speech } from "@/lib/voice";

/**
 * Only speaks tokens now on the public screen, so nobody can spend the voice credit on other text.
 * For a token still waiting, the clip is made ready but not sent: a name is heard only once it is called.
 */
export const GET = (req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter } = await counterFrom(ctx);
  const query = new URL(req.url).searchParams;
  const language = lang.parse(query.get("lang"));
  const label = query.get("token") ?? "";
  const token = await nameToCall(database, counter, label);
  if (!token) throw new Error("NOT_FOUND");
  const audio = await speech(database, language, label, token.nickname);
  if (!audio || !token.called) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
});
