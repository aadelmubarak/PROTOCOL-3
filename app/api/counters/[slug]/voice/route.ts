import { counterFrom, type SlugContext } from "@/lib/guard";
import { handle, lang } from "@/lib/http";
import { publicView } from "@/lib/queue";
import { speech } from "@/lib/voice";

/** Only speaks tokens now on the public screen, so nobody can spend the voice credit on other text. */
export const GET = (req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter } = await counterFrom(ctx);
  const query = new URL(req.url).searchParams;
  const language = lang.parse(query.get("lang"));
  const token = query.get("token") ?? "";
  const { serving, next } = await publicView(database, counter);
  if (token !== serving && !next.includes(token)) throw new Error("NOT_FOUND");
  const audio = await speech(database, language, token);
  if (!audio) return new Response(null, { status: 204 });
  return new Response(new Uint8Array(audio), {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
  });
});
