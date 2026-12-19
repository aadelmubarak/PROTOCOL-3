import { z } from "zod";
import { counterFrom, type SlugContext } from "@/lib/guard";
import { handle, lang, nickname } from "@/lib/http";
import { join } from "@/lib/queue";

export const POST = (req: Request, ctx: SlugContext) => handle(async () => {
  const input = z.object({ nickname, lang }).parse(await req.json());
  const { database, counter } = await counterFrom(ctx);
  return join(database, counter, input.nickname, input.lang);
});
